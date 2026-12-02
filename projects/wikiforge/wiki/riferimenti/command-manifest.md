---
type: Reference
title: "Command Manifest (generato)"
description: "Documentazione wiki-forge: Command Manifest (generato)."
resource: docs/riferimenti/COMMAND_MANIFEST.md
tags: [scope/docs, layer/generated, area/riferimenti, lang/it]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-riferimenti-command-manifest-md
    resource: docs/riferimenti/COMMAND_MANIFEST.md
    title: "Command Manifest (generato)"
    author: human:alby69
---
# Command Manifest (generato)

> GENERATED FILE — non modificare a mano. Rigenera con `npm run manifest`.
> Fonte: `scripts/gen_command_manifest.mjs`, derivata da `src/shared/api/contracts.ts`,
> `src/frontend/components/chat/commandCatalog.ts`, `src/backend/server/agentServer.ts`
> e `src/shared/mcp/definitions.ts`.

- Route HTTP: **123**
- Handler bus: **179**
- Comandi slash catalogati: **52**
- Comandi slash con case dedicato: **53**
- Tool MCP: **131**
- Profili MCP: `core` (15) · `research` (16) · `study` (15) · `review` (19) · `automation` (26) · `admin` (55)
- Gap noti: **0**

## Route HTTP

| Operazione | Metodo | Path | Handler bus |
|---|---|---|---|
| `docs.openapi` | GET | `/api/openapi.json` | sì |
| `docs.swagger` | GET | `/api/docs` | sì |
| `auth.me` | GET | `/api/auth/me` | sì |
| `auth.login` | POST | `/api/auth/login` | sì |
| `users.list` | GET | `/api/users` | sì |
| `users.create` | POST | `/api/users` | sì |
| `users.update` | PATCH | `/api/users/:id` | sì |
| `users.delete` | DELETE | `/api/users/:id` | sì |
| `ui.access` | GET | `/api/ui/access` | sì |
| `ui.preferences.get` | GET | `/api/ui/preferences` | sì |
| `ui.preferences.put` | PUT | `/api/ui/preferences` | sì |
| `graph.sync` | POST | `/api/v1/graph/sync` | sì |
| `graph.validate` | POST | `/api/v1/graph/validate` | sì |
| `graph.rag` | POST | `/api/v1/graph/rag` | sì |
| `graph.clusters` | GET | `/api/v1/graph/clusters` | sì |
| `graph.insights` | GET | `/api/v1/graph/insights` | sì |
| `graph.cypher` | POST | `/api/v1/graph/cypher` | sì |
| `graph.sync.neo4j` | POST | `/api/v1/graph/sync/neo4j` | sì |
| `graph.status` | GET | `/api/v1/graph/status` | sì |
| `graph.events` | GET | `/api/v1/graph/events` | sì |
| `graph.reconcile` | POST | `/api/v1/graph/reconcile` | sì |
| `skills.list` | GET | `/api/skills` | sì |
| `help.list` | GET | `/api/help` | sì |
| `help.get` | GET | `/api/help/:topicId` | sì |
| `scripts.list` | GET | `/api/scripts/list` | sì |
| `scripts.registry` | GET | `/api/scripts/registry` | sì |
| `scripts.schedule` | POST | `/api/scripts/schedule` | sì |
| `scripts.unschedule` | DELETE | `/api/scripts/schedule/:jobId` | sì |
| `scripts.execute` | POST | `/api/scripts/execute` | sì |
| `ke.useCases.list` | GET | `/api/ke/use-cases` | sì |
| `ke.useCases.execute` | POST | `/api/ke/use-cases/execute` | sì |
| `reviews.list` | GET | `/api/reviews` | sì |
| `reviews.add` | POST | `/api/reviews/add` | sì |
| `reviews.action` | POST | `/api/reviews/action` | sì |
| `reviews.notifications` | GET | `/api/reviews/notifications` | sì |
| `reviews.notifications.ack` | POST | `/api/reviews/notifications/ack` | sì |
| `collab.presence.list` | GET | `/api/collab/presence` | sì |
| `collab.presence.touch` | POST | `/api/collab/presence` | sì |
| `collab.activity.list` | GET | `/api/collab/activity` | sì |
| `collab.lock.acquire` | POST | `/api/collab/locks` | sì |
| `collab.lock.release` | POST | `/api/collab/locks/release` | sì |
| `ingest.queue.list` | GET | `/api/ingest/queue` | sì |
| `ingest.queue.add` | POST | `/api/ingest/queue/add` | sì |
| `ingest.queue.process` | POST | `/api/ingest/queue/process` | sì |
| `projects.list` | GET | `/api/projects` | sì |
| `projects.create` | POST | `/api/projects` | sì |
| `projects.import` | POST | `/api/projects/import` | sì |
| `projects.clone` | POST | `/api/projects/:id/clone` | sì |
| `projects.archive` | POST | `/api/projects/:id/archive` | sì |
| `projects.restore` | POST | `/api/projects/:id/restore` | sì |
| `projects.export` | GET | `/api/projects/:id/export` | sì |
| `projects.exportMarkdownZip` | GET | `/api/projects/:id/export/markdown.zip` | sì |
| `projects.stats` | GET | `/api/projects/:id/stats` | sì |
| `projects.config.get` | GET | `/api/projects/:id/config` | sì |
| `projects.config.put` | PUT | `/api/projects/:id/config` | sì |
| `projects.gguf.list` | GET | `/api/projects/:id/models/gguf` | sì |
| `projects.gguf.uploadStart` | POST | `/api/projects/:id/models/gguf/start` | sì |
| `projects.gguf.registerPath` | POST | `/api/projects/:id/models/gguf/register-path` | sì |
| `projects.gguf.uploadChunk` | POST | `/api/projects/:id/models/gguf/chunk` | sì |
| `projects.gguf.uploadFinalize` | POST | `/api/projects/:id/models/gguf/finalize` | sì |
| `projects.gguf.activate` | POST | `/api/projects/:id/models/gguf/activate` | sì |
| `projects.gguf.deactivate` | POST | `/api/projects/:id/models/gguf/deactivate` | sì |
| `projects.rename` | PATCH | `/api/projects/:id` | sì |
| `projects.delete` | DELETE | `/api/projects/:id` | sì |
| `changesets.list` | GET | `/api/v1/changesets` | sì |
| `changesets.stage` | POST | `/api/v1/changesets` | sì |
| `changesets.get` | GET | `/api/v1/changesets/:id` | sì |
| `changesets.apply` | POST | `/api/v1/changesets/:id/apply` | sì |
| `changesets.reject` | POST | `/api/v1/changesets/:id/reject` | sì |
| `git.status` | GET | `/api/git/status` | sì |
| `git.roundtrip` | POST | `/api/git/roundtrip` | sì |
| `observability.usage` | GET | `/api/observability/usage` | sì |
| `schedule.status` | GET | `/api/ke/schedule` | sì |
| `schedule.events` | GET | `/api/ke/schedule/events` | sì |
| `schedule.runs` | GET | `/api/ke/schedule/runs` | sì |
| `schedule.run` | POST | `/api/ke/schedule/:jobId/run` | sì |
| `schedule.cancel` | POST | `/api/ke/schedule/:jobId/cancel` | sì |
| `schedule.patch` | PATCH | `/api/ke/schedule/:jobId` | sì |
| `schedule.decisions` | GET | `/api/ke/schedule/decisions` | sì |
| `schedule.approvals` | GET | `/api/ke/schedule/approvals` | sì |
| `schedule.trigger` | POST | `/api/ke/schedule/trigger` | sì |
| `schedule.approvalDecision` | POST | `/api/ke/schedule/approvals/:id/:action` | sì |
| `files.download` | GET | `/api/files/download` | sì |
| `review.meta` | GET | `/api/notes/review/meta` | sì |
| `review.verify` | POST | `/api/notes/review/verify` | sì |
| `review.citations` | POST | `/api/notes/review/citations` | sì |
| `review.digest` | GET | `/api/notes/review/digest` | sì |
| `review.critique` | POST | `/api/notes/review/critique` | sì |
| `review.snapshots` | GET | `/api/notes/review/snapshots` | sì |
| `review.diff` | GET | `/api/notes/review/diff` | sì |
| `review.restore` | POST | `/api/notes/review/restore` | sì |
| `research.search` | GET | `/api/notes/research/search` | sì |
| `research.backlinks` | GET | `/api/notes/research/backlinks` | sì |
| `research.related` | GET | `/api/notes/research/related` | sì |
| `research.trace` | GET | `/api/notes/research/trace` | sì |
| `research.consult` | POST | `/api/notes/research/consult` | sì |
| `research.promoteAnswer` | POST | `/api/notes/research/promote-answer` | sì |
| `research.deepResearch` | POST | `/api/notes/research/deep-research` | sì |
| `study.guide` | POST | `/api/notes/study/guide` | sì |
| `study.quiz` | POST | `/api/notes/study/quiz` | sì |
| `study.mindmap` | POST | `/api/notes/study/mindmap` | sì |
| `study.audioOverview` | POST | `/api/notes/study/audio-overview` | sì |
| `study.note` | POST | `/api/notes/study/note` | sì |
| `study.promoteNote` | POST | `/api/notes/study/promote-note` | sì |
| `study.thesisChapter` | POST | `/api/notes/study/thesis-chapter` | sì |
| `wiki.notes.list` | GET | `/api/wiki/notes` | sì |
| `templates.list` | GET | `/api/templates` | sì |
| `wiki.folders.list` | GET | `/api/wiki/folders` | sì |
| `wiki.scratchpad.list` | GET | `/api/wiki/scratchpad` | sì |
| `wiki.scratchpad.delete` | POST | `/api/wiki/scratchpad/delete` | sì |
| `wiki.note.save` | POST | `/api/wiki/save` | sì |
| `wiki.note.applyEdit` | POST | `/api/wiki/apply-edit` | sì |
| `wiki.note.attach` | POST | `/api/wiki/attach` | sì |
| `chat.send` | POST | `/api/chat` | sì |
| `wiki.folder.create` | POST | `/api/wiki/folder/create` | sì |
| `wiki.file.create` | POST | `/api/wiki/file/create` | sì |
| `wiki.rename` | POST | `/api/wiki/rename` | sì |
| `wiki.move` | POST | `/api/wiki/move` | sì |
| `wiki.delete` | POST | `/api/wiki/delete` | sì |
| `wiki.trash.list` | GET | `/api/wiki/trash` | sì |
| `wiki.trash.restore` | POST | `/api/wiki/trash/restore` | sì |
| `wiki.upload` | POST | `/api/wiki/upload` | sì |
| `wiki.ingest` | POST | `/api/wiki/ingest` | sì |

## Comandi slash

| Comando | Categoria | Case dedicato |
|---|---|---|
| `compile` | ingest | sì |
| `convert-only` | ingest | sì |
| `ingest` | ingest | sì |
| `recompile` | ingest | sì |
| `new-article` | curate | sì |
| `merge` | curate | sì |
| `split` | curate | sì |
| `stub` | curate | sì |
| `retag` | curate | sì |
| `export-semantic` | curate | sì |
| `apply` | curate | sì |
| `audit` | audit | sì |
| `reindex` | audit | sì |
| `prune` | audit | sì |
| `lint-frontmatter` | audit | sì |
| `ontology-check` | audit | sì |
| `stats` | audit | sì |
| `maturity` | audit | sì |
| `adversarial-review` | review | sì |
| `verify` | review | sì |
| `verify-citations` | review | sì |
| `human-review` | review | sì |
| `digest` | review | sì |
| `diff` | review | sì |
| `consult` | query | sì |
| `search` | query | sì |
| `backlinks` | query | sì |
| `related` | query | sì |
| `trace` | query | sì |
| `deep-research` | query | sì |
| `study-guide` | study | sì |
| `quiz` | study | sì |
| `mindmap` | study | sì |
| `audio-overview` | study | sì |
| `note` | study | sì |
| `promote-note` | study | sì |
| `thesis-chapter` | study | sì |
| `schema-lint` | ke | sì |
| `schema-infer` | ke | sì |
| `validate-cq` | ke | sì |
| `suggest-odp` | ke | sì |
| `neuro-check` | ke | sì |
| `ke-maturity` | ke | sì |
| `slides` | slides | sì |
| `generate-slides` | slides | sì |
| `wizard` | utility | sì |
| `skill` | utility | sì |
| `export` | utility | sì |
| `template show` | utility | sì |
| `sources regenerate` | utility | sì |
| `tag-suggest` | utility | sì |
| `help` | utility | sì |

## Tool MCP

| Tool | OperationId | Profili | Mutante | Legacy |
|---|---|---|---|---|
| `wf_docs_openapi` | `docs.openapi` | core, research | no | no |
| `wf_docs_swagger` | `docs.swagger` | research | no | no |
| `wf_auth_me` | `auth.me` | core, admin | no | no |
| `wf_auth_login` | `auth.login` | admin | sì | no |
| `wf_users_list` | `users.list` | admin | no | no |
| `wf_users_create` | `users.create` | admin | sì | no |
| `wf_users_update` | `users.update` | admin | sì | no |
| `wf_users_delete` | `users.delete` | admin | sì | no |
| `wf_ui_access` | `ui.access` | core, admin | no | no |
| `wf_ui_preferences_get` | `ui.preferences.get` | admin | no | no |
| `wf_ui_preferences_put` | `ui.preferences.put` | admin | sì | no |
| `wf_graph_sync` | `graph.sync` | admin | sì | no |
| `wf_graph_validate` | `graph.validate` | admin | sì | no |
| `wf_graph_rag` | `graph.rag` | admin | sì | no |
| `wf_graph_clusters` | `graph.clusters` | research | no | no |
| `wf_graph_insights` | `graph.insights` | research | no | no |
| `wf_graph_cypher` | `graph.cypher` | admin | sì | no |
| `wf_graph_sync_neo4j` | `graph.sync.neo4j` | admin | sì | no |
| `wf_graph_status` | `graph.status` | core, research | no | no |
| `wf_graph_events` | `graph.events` | research | no | no |
| `wf_graph_reconcile` | `graph.reconcile` | admin | sì | no |
| `wf_skills_list` | `skills.list` | core, research | no | no |
| `wf_help_list` | `help.list` | core, research | no | no |
| `wf_help_get` | `help.get` | core, research | no | no |
| `wf_scripts_list` | `scripts.list` | automation | no | no |
| `wf_scripts_registry` | `scripts.registry` | automation | no | no |
| `wf_scripts_schedule` | `scripts.schedule` | automation | sì | no |
| `wf_scripts_unschedule` | `scripts.unschedule` | automation | sì | no |
| `wf_scripts_execute` | `scripts.execute` | automation | sì | no |
| `wf_ke_useCases_list` | `ke.useCases.list` | automation | no | no |
| `wf_ke_useCases_execute` | `ke.useCases.execute` | automation | sì | no |
| `wf_reviews_list` | `reviews.list` | review | no | no |
| `wf_reviews_add` | `reviews.add` | review | sì | no |
| `wf_reviews_action` | `reviews.action` | review | sì | no |
| `wf_reviews_notifications` | `reviews.notifications` | review | no | no |
| `wf_reviews_notifications_ack` | `reviews.notifications.ack` | review | sì | no |
| `wf_collab_presence_list` | `collab.presence.list` | admin | no | no |
| `wf_collab_presence_touch` | `collab.presence.touch` | admin | sì | no |
| `wf_collab_activity_list` | `collab.activity.list` | admin | no | no |
| `wf_collab_lock_acquire` | `collab.lock.acquire` | admin | sì | no |
| `wf_collab_lock_release` | `collab.lock.release` | admin | sì | no |
| `wf_ingest_queue_list` | `ingest.queue.list` | automation | no | no |
| `wf_ingest_queue_add` | `ingest.queue.add` | automation | sì | no |
| `wf_ingest_queue_process` | `ingest.queue.process` | automation | sì | no |
| `wf_projects_list` | `projects.list` | admin | no | no |
| `wf_projects_create` | `projects.create` | admin | sì | no |
| `wf_projects_import` | `projects.import` | admin | sì | no |
| `wf_projects_clone` | `projects.clone` | admin | sì | no |
| `wf_projects_archive` | `projects.archive` | admin | sì | no |
| `wf_projects_restore` | `projects.restore` | admin | sì | no |
| `wf_projects_export` | `projects.export` | admin | no | no |
| `wf_projects_exportMarkdownZip` | `projects.exportMarkdownZip` | admin | no | no |
| `wf_projects_stats` | `projects.stats` | core, admin | no | no |
| `wf_projects_config_get` | `projects.config.get` | admin | no | no |
| `wf_projects_config_put` | `projects.config.put` | admin | sì | no |
| `wf_projects_gguf_list` | `projects.gguf.list` | admin | no | no |
| `wf_projects_gguf_uploadStart` | `projects.gguf.uploadStart` | admin | sì | no |
| `wf_projects_gguf_registerPath` | `projects.gguf.registerPath` | admin | sì | no |
| `wf_projects_gguf_uploadChunk` | `projects.gguf.uploadChunk` | admin | sì | no |
| `wf_projects_gguf_uploadFinalize` | `projects.gguf.uploadFinalize` | admin | sì | no |
| `wf_projects_gguf_activate` | `projects.gguf.activate` | admin | sì | no |
| `wf_projects_gguf_deactivate` | `projects.gguf.deactivate` | admin | sì | no |
| `wf_projects_rename` | `projects.rename` | admin | sì | no |
| `wf_projects_delete` | `projects.delete` | admin | sì | no |
| `wf_changesets_list` | `changesets.list` | core, review | no | no |
| `wf_changesets_stage` | `changesets.stage` | review | sì | no |
| `wf_changesets_get` | `changesets.get` | review | no | no |
| `wf_changesets_apply` | `changesets.apply` | review | sì | no |
| `wf_changesets_reject` | `changesets.reject` | review | sì | no |
| `wf_git_status` | `git.status` | admin | no | no |
| `wf_git_roundtrip` | `git.roundtrip` | admin | sì | no |
| `wf_observability_usage` | `observability.usage` | admin | no | no |
| `wf_schedule_status` | `schedule.status` | automation | no | no |
| `wf_schedule_events` | `schedule.events` | automation | no | no |
| `wf_schedule_runs` | `schedule.runs` | automation | no | no |
| `wf_schedule_run` | `schedule.run` | automation | sì | no |
| `wf_schedule_cancel` | `schedule.cancel` | automation | sì | no |
| `wf_schedule_patch` | `schedule.patch` | automation | sì | no |
| `wf_schedule_decisions` | `schedule.decisions` | automation | no | no |
| `wf_schedule_approvals` | `schedule.approvals` | automation | no | no |
| `wf_schedule_trigger` | `schedule.trigger` | automation | sì | no |
| `wf_schedule_approvalDecision` | `schedule.approvalDecision` | automation | sì | no |
| `wf_files_download` | `files.download` | automation | no | no |
| `wf_review_meta` | `review.meta` | review | no | no |
| `wf_review_verify` | `review.verify` | review | sì | no |
| `wf_review_citations` | `review.citations` | review | sì | no |
| `wf_review_digest` | `review.digest` | core, review | no | no |
| `wf_review_critique` | `review.critique` | review | sì | no |
| `wf_review_snapshots` | `review.snapshots` | core, review | no | no |
| `wf_review_diff` | `review.diff` | review | no | no |
| `wf_review_restore` | `review.restore` | review | sì | no |
| `wf_research_search` | `research.search` | core, research | no | no |
| `wf_research_backlinks` | `research.backlinks` | core, research | no | no |
| `wf_research_related` | `research.related` | research | no | no |
| `wf_research_trace` | `research.trace` | research | no | no |
| `wf_research_consult` | `research.consult` | research | sì | no |
| `wf_research_promoteAnswer` | `research.promoteAnswer` | research | sì | no |
| `wf_research_deepResearch` | `research.deepResearch` | research | sì | no |
| `wf_study_guide` | `study.guide` | study | sì | no |
| `wf_study_quiz` | `study.quiz` | study | sì | no |
| `wf_study_mindmap` | `study.mindmap` | study | sì | no |
| `wf_study_audioOverview` | `study.audioOverview` | study | sì | no |
| `wf_study_note` | `study.note` | study | sì | no |
| `wf_study_promoteNote` | `study.promoteNote` | study | sì | no |
| `wf_study_thesisChapter` | `study.thesisChapter` | study | sì | no |
| `wf_wiki_notes_list` | `wiki.notes.list` | core, study | no | no |
| `wf_templates_list` | `templates.list` | automation | no | no |
| `wf_wiki_folders_list` | `wiki.folders.list` | study | no | no |
| `wf_wiki_scratchpad_list` | `wiki.scratchpad.list` | study | no | no |
| `wf_wiki_scratchpad_delete` | `wiki.scratchpad.delete` | admin | sì | no |
| `wf_wiki_note_save` | `wiki.note.save` | admin | sì | no |
| `wf_wiki_note_applyEdit` | `wiki.note.applyEdit` | admin | sì | no |
| `wf_wiki_note_attach` | `wiki.note.attach` | admin | sì | no |
| `wf_chat_send` | `chat.send` | automation | sì | no |
| `wf_wiki_folder_create` | `wiki.folder.create` | admin | sì | no |
| `wf_wiki_file_create` | `wiki.file.create` | admin | sì | no |
| `wf_wiki_rename` | `wiki.rename` | admin | sì | no |
| `wf_wiki_move` | `wiki.move` | admin | sì | no |
| `wf_wiki_delete` | `wiki.delete` | admin | sì | no |
| `wf_wiki_trash_list` | `wiki.trash.list` | study | no | no |
| `wf_wiki_trash_restore` | `wiki.trash.restore` | admin | sì | no |
| `wf_wiki_upload` | `wiki.upload` | admin | sì | no |
| `wf_wiki_ingest` | `wiki.ingest` | admin | sì | no |
| `search_wiki` | `wiki.notes.list` | core, study | no | sì |
| `get_concept_metadata` | `wiki.notes.list` | study | no | sì |
| `get_line_anchored_citation` | `wiki.notes.list` | study | no | sì |
| `list_trust_tiers` | `wiki.notes.list` | study | no | sì |
| `get_version_history` | `review.snapshots` | review | no | sì |
| `validate_competency_question` | `ke.useCases.execute` | automation | no | sì |
| `get_ontology_gaps` | `ke.useCases.execute` | automation | no | sì |
| `execute_ke_use_case` | `ke.useCases.execute` | automation | sì | sì |

## Gap noti

| Tipo | ID | Dettaglio |
|---|---|---|

