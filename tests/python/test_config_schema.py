"""A8 — config.toml must be validated against one declarative schema."""

import json
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

from src.backend.wikiforge.core.config import ConfigError, get_project_config
from src.backend.wikiforge.core.config_schema import (
    CONFIG_SCHEMA,
    validate_config_file,
    validate_config_shape,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
REPO_CONFIG = REPO_ROOT / "config" / "config.toml"
FIXTURE_CONFIG = Path(__file__).resolve().parents[1] / "fixtures" / "ke_wiki" / "config.toml"


def test_schema_is_a_single_declarative_source():
    for section in ("project", "paths", "mcp", "conversion", "audio", "agent", "llm", "okf"):
        assert section in CONFIG_SCHEMA


def test_real_and_fixture_configs_are_valid():
    assert validate_config_file(REPO_CONFIG) == []
    assert validate_config_file(FIXTURE_CONFIG) == []


def test_mcp_profile_is_constrained():
    assert validate_config_shape({"mcp": {"profile": "core"}}) == []
    problems = validate_config_shape({"mcp": {"profile": "superadmin"}})
    assert any("mcp.profile" in problem for problem in problems)


def test_privacy_mode_is_constrained():
    assert validate_config_shape({"privacy": {"mode": "airgapped"}}) == []
    problems = validate_config_shape({"privacy": {"mode": "online"}})
    assert any("privacy.mode" in problem for problem in problems)


def test_airgapped_profile_is_valid():
    assert validate_config_file(REPO_ROOT / "config" / "airgapped.toml") == []


def test_unknown_sections_are_tolerated():
    problems = validate_config_shape({"project": {"name": "x"}, "future": {"a": 1}})
    assert problems == []


def test_wrong_scalar_type_is_reported_with_path():
    data = {"project": {"name": 123}}
    problems = validate_config_shape(data, source="custom.toml")
    assert len(problems) == 1
    assert "custom.toml.project.name" in problems[0]
    assert "expected str, got int" in problems[0]


def test_table_expected_but_scalar_given():
    problems = validate_config_shape({"paths": "wiki"})
    assert any("paths: expected table, got str" in p for p in problems)


def test_all_path_values_must_be_strings():
    problems = validate_config_shape({"paths": {"wiki": "wiki", "output": 5}})
    assert any("paths.output: expected str, got int" in p for p in problems)


def test_bool_is_not_accepted_as_int():
    problems = validate_config_shape(
        {"agent": {"llm": {"max_tokens": True}}}
    )
    assert any("max_tokens: expected int, got bool" in p for p in problems)


def test_list_item_types_are_validated():
    problems = validate_config_shape(
        {"agent": {"llm": {"opencode_args": ["run", 7]}}}
    )
    assert any("opencode_args[1]: expected str, got int" in p for p in problems)


def test_nested_table_items_are_validated():
    problems = validate_config_shape(
        {
            "okf": {
                "migration": {
                    "folder_type_map": [{"folder": "papers", "type": 1}]
                }
            }
        }
    )
    assert any("folder_type_map[0].type: expected str, got int" in p for p in problems)


def test_root_must_be_a_table():
    assert validate_config_shape(["not", "a", "table"])[0].endswith(
        "root must be a TOML table, got list"
    )


def test_get_project_config_raises_on_invalid_shape(tmp_path):
    cfg_dir = tmp_path / "config"
    cfg_dir.mkdir()
    (cfg_dir / "config.toml").write_text(
        '[project]\nname = 42\n[paths]\nwiki = "wiki"\n', encoding="utf-8"
    )
    with pytest.raises(ConfigError, match="Invalid configuration"):
        get_project_config(tmp_path)


def test_cli_contract_is_reusable_from_node(tmp_path):
    bad = tmp_path / "bad.toml"
    bad.write_text('[project]\nname = 7\n', encoding="utf-8")
    proc = subprocess.run(
        [sys.executable, "-m", "src.backend.wikiforge.core.config_schema", str(bad)],
        capture_output=True,
        text=True,
        cwd=str(Path(__file__).resolve().parents[2]),
    )
    assert proc.returncode == 1
    payload = json.loads(proc.stdout)
    assert payload["file"] == str(bad)
    assert payload["valid"] is False
    assert any("project.name" in p for p in payload["problems"])


# --- C0: Neo4j configuration is declared but inert -------------------------

def test_neo4j_section_is_part_of_the_schema():
    assert "neo4j" in CONFIG_SCHEMA
    assert set(CONFIG_SCHEMA["neo4j"]) == {
        "enabled", "uri", "user", "passwordEnv", "database", "tls", "projects",
    }


def test_repo_config_declares_disabled_neo4j_connection():
    assert validate_config_file(REPO_CONFIG) == []
    with REPO_CONFIG.open("rb") as fh:
        neo4j = tomllib.load(fh)["neo4j"]

    assert neo4j["enabled"] is False
    assert neo4j["uri"] == "bolt://localhost:7687"
    assert neo4j["user"] == "neo4j"
    assert neo4j["passwordEnv"] == "NEO4J_PASSWORD"
    assert neo4j["database"] == "neo4j"
    assert neo4j["tls"] is False
    assert neo4j["projects"] == {"default": "neo4j", "tesi": "tesi", "wikiforge": "wikiforge"}


def test_project_configs_keep_the_same_inert_neo4j_section():
    for name in ("tesi", "wikiforge"):
        config_path = REPO_ROOT / "projects" / name / "config.toml"
        assert validate_config_file(config_path) == []
        with config_path.open("rb") as fh:
            assert tomllib.load(fh)["neo4j"]["enabled"] is False


def test_neo4j_wrong_types_are_reported_with_full_path():
    problems = validate_config_shape({
        "neo4j": {"enabled": "yes", "tls": 1, "projects": {"default": 7}}
    })
    assert any("neo4j.enabled: expected bool, got str" in p for p in problems)
    assert any("neo4j.tls: expected bool, got int" in p for p in problems)
    assert any("neo4j.projects.default: expected str, got int" in p for p in problems)


def test_config_validation_does_not_import_or_connect_to_neo4j():
    """C0 must stay inert: validation only parses TOML, no driver is loaded."""
    assert "neo4j" not in sys.modules
    assert validate_config_file(REPO_CONFIG) == []
    assert "neo4j" not in sys.modules


def test_requirements_pin_neo4j_and_declare_networkx():
    lines = [line.strip() for line in (REPO_ROOT / "requirements.txt").read_text(encoding="utf-8").splitlines()]
    assert "neo4j>=5.26,<6.0" in lines
    assert "networkx>=3.4,<4.0" in lines


# --- B2: RBAC catalogue is declared but inert -------------------------------

def test_enterprise_schema_declares_the_rbac_catalogue():
    enterprise = CONFIG_SCHEMA["enterprise"]
    assert set(enterprise) == {
        "enable_rbac", "cloud_backup_webdav", "auth", "roles", "projectAcls",
    }
    assert set(enterprise["auth"]) == {
        "issuer", "audience", "jwksUrl", "samlMetadataUrl",
        "provider", "clientId", "authorizationUrl", "tokenUrl",
        "actorClaim", "rolesClaim", "roleMap",
    }


def _enterprise(config_path):
    with config_path.open("rb") as fh:
        return tomllib.load(fh)["enterprise"]


def test_repo_config_declares_four_inert_roles():
    assert validate_config_file(REPO_CONFIG) == []
    enterprise = _enterprise(REPO_CONFIG)
    assert enterprise["enable_rbac"] is False
    assert list(enterprise["roles"]) == ["Reader", "Contributor", "KnowledgeEngineer", "Admin"]
    assert all(
        isinstance(permissions, list) and all(isinstance(p, str) for p in permissions)
        for permissions in enterprise["roles"].values()
    )
    assert set(enterprise["projectAcls"]) == {"default", "tesi", "wikiforge"}
    assert all(acl == list(enterprise["roles"]) for acl in enterprise["projectAcls"].values())
    assert "auth" not in enterprise  # B6: still commented out


def test_project_configs_keep_the_same_rbac_catalogue():
    for name in ("tesi", "wikiforge"):
        config_path = REPO_ROOT / "projects" / name / "config.toml"
        assert validate_config_file(config_path) == []
        enterprise = _enterprise(config_path)
        assert enterprise["enable_rbac"] is False
        assert list(enterprise["roles"]) == ["Reader", "Contributor", "KnowledgeEngineer", "Admin"]


def test_rbac_wrong_types_are_reported_with_full_path():
    problems = validate_config_shape({
        "enterprise": {
            "enable_rbac": "yes",
            "auth": {"issuer": 7},
            "roles": {"Reader": ["read", 3]},
            "projectAcls": {"default": 7},
        }
    })
    assert any("enterprise.enable_rbac: expected bool, got str" in p for p in problems)
    assert any("enterprise.auth.issuer: expected str, got int" in p for p in problems)
    assert any("enterprise.roles.Reader[1]: expected str, got int" in p for p in problems)
    assert any("enterprise.projectAcls.default: expected list, got int" in p for p in problems)
