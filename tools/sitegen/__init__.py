"""sitegen — the RaihanOS static site generator (Python 3.10+, standard library only).

Layers, from the inside out (each module only imports the ones above it):

    config      paths, site constants and the ordered asset lists
    errors      BuildError, the only exception the CLI reports
    security    URL allowlist and privacy guard
    markup      escaped HTML builder (the only way markup is produced)
    content     load content/*.json and validate it
    templating  fill templates/*.html and version asset URLs
    views/      turn validated content into markup (semantic page, CV, <head> assets)
    build       compose everything into {output path: file text}

The command-line entry point is tools/generate.py.
"""
