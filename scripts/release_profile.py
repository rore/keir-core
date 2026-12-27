"""Compiler producer versions used by Core distributions."""


def compiler_version(distribution):
    return {"0.5.1": "0.5.0", "0.5.2": "0.5.0"}.get(distribution, distribution)


def authoring_asset(distribution):
    return {"0.5.2": "keir-authoring-0.1.0.tgz"}.get(distribution)
