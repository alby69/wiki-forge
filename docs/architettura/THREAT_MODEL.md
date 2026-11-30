# Threat model — Wiki-Forge

**Versione:** 1.0 (Fase 107)  
**Ambito:** API Node, worker Python, UI, MCP, vault wiki, registry modelli GGUF, CI.  
**Assunzione di base:** il vault wiki è contenuto non attendibile anche quando è firmato da un processo automatico; solo l'umano autorizzato può approvare effetti.

## 1. Superficie e flussi

| Flusso | Dati in ingresso | Effetto possibile | Controllo principale |
| --- | --- | --- | --- |
| Chat `/consult`, `/compile`, `/audit` | note wiki, prompt utente | lettura, scrittura, chiamate LLM | `turnGuard`, changeset, capability RBAC |
| `scripts.execute`, use case KE | argomenti JSON, registry script | esecuzione processo | `spawnManaged`, sandbox air-gap, approvazione scheduler |
| MCP `tools/list`, `tools/call` | profilo, operazioni RBAC | tool mutanti | `src/shared/mcp/profiles.ts`, `ui.access` |
| Upload/registro GGUF | file binario o percorso locale | esecuzione modello nativo | validazione header, SHA-256, directory dedicata |
| Web clip | URL remoto | download HTML | allowlist URL, `assert_network_allowed()` |
| IdP OAuth/OIDC | issuer remoto | autenticazione | fail closed, disabilitato in air-gap |
| Export slide | template HTML | rendering nel browser | asset locali in `vendor/reveal` |

## 2. STRIDE

| Minaccia | Esempio | Mitigazione | Stato |
| --- | --- | --- | --- |
| **Spoofing** | note con frontmatter `trust: human-reviewed` falsificato | `trustTier` e firma changeset; i contenuti rilevati come rischiosi sono forzati a `trust: untrusted` | Parziale: la firma crittografica non è ancora implementata |
| **Tampering** | prompt injection in una nota induce `/compile` a sovrascrivere la wiki | `detectHiddenInstructions()` + `turnGuard`: dopo lettura non attendibile i comandi con effetti richiedono `confirmEffects=true` nello stesso turno | Implementato |
| **Repudiation** | tool MCP mutante senza traccia | audit dei changeset e `actor` canonico nel bus | Implementato |
| **Information disclosure** | exfiltration di token o system prompt verso URL esterno | `redactSecrets()`, `validate_url()`, blocco URL metadata/localhost, fail-closed IdP in air-gap | Implementato |
| **Denial of service** | header GGUF con conteggi assurdi, upload enorme, script infinito | limiti `LOCAL_MODEL_LIMITS`, fuzz header, `timeout`/`prlimit` in sandbox, output troncato | Implementato |
| **Elevation of privilege** | profilo MCP `admin` usato da viewer | filtro `ui.access.operations` + profili dichiarati; capability Admin per registro GGUF | Implementato |

## 3. Air-gapped profile

`[privacy].mode = "airgapped"` (o `WIKI_FORGE_PRIVACY_MODE=airgapped`) applica:

- provider cloud (`anthropic`, `openai_compatible`, `opencode`) rifiutati da `LlmClientFactory`;
- script con `automation.requires` contenente `network` rifiutati prima dello spawn;
- worker LLM e script avviati tramite bubblewrap con `--unshare-net`, filesystem read-only, directory esplicite scrivibili, UID/GID `nobody`, limiti CPU/RAM/tempo;
- web clip e discovery IdP bloccati;
- nessun CDN: le slide usano `vendor/reveal/*`;
- badge `AIR-GAPPED` nella UI.

Se bubblewrap non è disponibile, l'avvio in air-gap **fallisce** invece di degradare silenziosamente.

## 4. Catena di fornitura modelli

- Header GGUF validato prima della registrazione (magic, versione, conteggi, stringhe e array entro i limiti).
- SHA-256 obbligatorio per registrazione da percorso locale; opzionale ma verificato per upload a chunk.
- Fuzz deterministico su 10.000 input: il validatore restituisce sempre un esito senza sollevare eccezioni.
- Upload riprendibile: `uploadId` e chunk già ricevuti persistono in `.wiki-forge/llm/uploads/`; i chunk duplicati vengono ignorati.

## 5. Residui accettati

- La sandbox richiede `bwrap` e `prlimit` installati nell'host; in assenza si fail-closed.
- La protezione contro il prompt injection è difesa in profondità, non una garanzia semantica: il modello può ancora produrre testo malevolo, ma non può eseguire effetti senza conferma umana.
- La firma crittografica dei modelli e la notarizzazione SBOM non sono coperte da questa fase.
