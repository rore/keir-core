"""Compiler producer versions used by Core distributions."""


def compiler_version(distribution):
    return "0.5.0" if distribution in ("0.5.1", "0.5.2", "0.6.0") else distribution


def evaluation_compiler_version(distribution):
    return "0.6.0" if distribution == "0.6.0" else None


def configured_compiler_version(distribution):
    return "0.7.0" if distribution == "0.6.0" else None


def authoring_asset(distribution):
    return {"0.5.2": "keir-authoring-0.1.0.tgz", "0.6.0": "keir-authoring-0.1.3.tgz"}.get(distribution)
