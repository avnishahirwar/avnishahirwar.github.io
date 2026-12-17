#!/usr/bin/env python3
"""Shared helpers for the native Hindi calculator batches.

Every batch module builds its own `pages(field, result)` list. These helpers
only remove the repeated JavaScript prelude so each new page can focus on its
own formula.
"""
from __future__ import annotations

JS_HEAD = (
    "const n=(id)=>{const e=document.getElementById(id);const v=e?Number(e.value):0;"
    "return Number.isFinite(v)?v:0;};\n"
    "const s=(id)=>{const e=document.getElementById(id);return e?e.value:'';};\n"
    "const txt=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t;};\n"
    "const num=(x,d)=>{const f=Math.pow(10,d===undefined?0:d);"
    "return (Math.round(x*f)/f).toLocaleString('hi-IN');};\n"
    "const inr=(x)=>{const f=Math.round(x);return '₹'+f.toLocaleString('hi-IN');};\n"
)


def script(body: str, guard: str = "", extra: str = "") -> str:
    """Wrap a calculation body into the inline script the shell expects."""
    lines = [JS_HEAD + extra + "\n",
             "const calculate=()=>{const err=document.getElementById('error');"
             "if(err)err.textContent='';"]
    if guard:
        lines.append(f" {guard}")
    lines += [body.strip(), "};",
              "document.getElementById('calculate').addEventListener('click',calculate);",
              "document.querySelectorAll('input,select').forEach("
              "el=>el.addEventListener('input',calculate));",
              "calculate();"]
    return "\n".join(lines)


EYEBROW = "हिंदी कैलकुलेटर · Friendly Calculator"


def mk(slug: str, title: str, desc: str, h1: str, lede: str, *, fields, results,
       formula_short: str, formula_html: str, formula_note: str, example: str,
       limits: str, notes, faq, script: str, en_slug: str | None = None,
       eyebrow: str = EYEBROW, form_title: str = "अपना विवरण भरें",
       button: str = "गणना करें", tweet: str | None = None,
       formula_heading: str = "गणना का सूत्र", extra: str = "") -> dict:
    """Build one page config with the boilerplate already filled in."""
    return {
        "slug": slug,
        "en_slug": slug if en_slug is None else en_slug,
        "title": title,
        "desc": desc,
        "tweet": tweet or desc[:110],
        "eyebrow": eyebrow,
        "h1": h1,
        "lede": lede,
        "form_title": form_title,
        "button": button,
        "fields": fields,
        "results": results,
        "formula_short": formula_short,
        "formula_heading": formula_heading,
        "formula_html": formula_html,
        "formula_note": formula_note,
        "example_heading": "उदाहरण",
        "example": example,
        "limits_heading": "सीमाएँ",
        "limits": limits,
        "notes": notes,
        "faq": faq,
        "script": script,
        "extra": [extra] if extra else [],
    }
