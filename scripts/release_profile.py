"""Compiler producer versions used by Core distributions."""


def compiler_version(distribution):
    return {"0.5.1": "0.5.0"}.get(distribution, distribution)
