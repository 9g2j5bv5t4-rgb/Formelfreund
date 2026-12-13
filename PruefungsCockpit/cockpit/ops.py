"""Operation registry: one function, three interfaces.

Every operation registered with :func:`op` is available

* in the web UI and over HTTP:  ``POST /api/ops/<name>`` with a JSON body,
* on the command line:          ``cockpit call <name> key=value ...``,
* for Claude via MCP:           as a tool named ``<name>`` (dots become underscores).

The docstring is the description Claude sees, so keep it precise.
"""

from __future__ import annotations

import inspect
import typing
from dataclasses import dataclass
from typing import Any, Callable

from .db import ACTOR


@dataclass
class Op:
    name: str
    fn: Callable[..., Any]
    write: bool
    doc: str

    @property
    def tool_name(self) -> str:
        return self.name.replace(".", "_")

    def params(self) -> list[dict]:
        sig = inspect.signature(self.fn)
        hints = typing.get_type_hints(self.fn)
        out = []
        for p in sig.parameters.values():
            out.append(
                {
                    "name": p.name,
                    "type": _type_name(hints.get(p.name, Any)),
                    "required": p.default is inspect.Parameter.empty,
                    "default": None if p.default is inspect.Parameter.empty else p.default,
                }
            )
        return out


REGISTRY: dict[str, Op] = {}


def op(name: str, write: bool = False):
    def deco(fn):
        REGISTRY[name] = Op(name, fn, write, inspect.cleandoc(fn.__doc__ or ""))
        return fn

    return deco


def _type_name(t: Any) -> str:
    return getattr(t, "__name__", None) or str(t).replace("typing.", "")


class OpError(Exception):
    """An expected error with a message meant for the user."""


def call(name: str, args: dict | None = None, actor: str = "app") -> Any:
    from . import services  # noqa: F401  (registers all operations)

    if name not in REGISTRY:
        raise OpError(f"Unbekannte Operation: {name}")
    o = REGISTRY[name]
    args = dict(args or {})
    sig = inspect.signature(o.fn)
    unknown = set(args) - set(sig.parameters)
    if unknown:
        raise OpError(f"Unbekannte Parameter für {name}: {', '.join(sorted(unknown))}")
    token = ACTOR.set(actor)
    try:
        return o.fn(**args)
    except TypeError as e:  # missing arguments
        raise OpError(str(e)) from e
    finally:
        ACTOR.reset(token)


def catalog() -> list[dict]:
    from . import services  # noqa: F401

    return [
        {"name": o.name, "write": o.write, "doc": o.doc, "params": o.params()}
        for o in sorted(REGISTRY.values(), key=lambda o: o.name)
    ]
