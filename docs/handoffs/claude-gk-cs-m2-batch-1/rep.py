"""Applies exact one-time replacements to a lesson script: used while revising; each old text must occur once."""
import sys


def apply(name, pairs):
    s = open(name).read()
    for a, b in pairs:
        assert s.count(a) == 1, (name, s.count(a), a[:70])
        s = s.replace(a, b)
    open(name, 'w').write(s)
