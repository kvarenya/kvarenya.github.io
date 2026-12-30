"""Read documents/resume.tex and turn it into HTML.

Understands the macros the resume uses: \\section, \\resumeSubheading,
\\resumeProjectHeading, \\resumeItem, and the \\textbf{Label:} lines under Technical Skills.
Also reads the %web: comments, which only affect the homepage cards. resume.tex explains them.
Raises ValueError on anything it can't read, so a build fails rather than publishing gaps.
"""
import html
import re


def group(s, i):
    """Return (contents, end) of the {...} group starting at or after s[i]."""
    while s[i].isspace():
        i += 1
    if s[i] != "{":
        raise ValueError("expected { near: " + s[i:i + 40])
    depth, start = 0, i + 1
    while True:
        if s[i] == "\\":
            i += 2
            continue
        depth += {"{": 1, "}": -1}.get(s[i], 0)
        i += 1
        if depth == 0:
            return s[start:i - 1], i


def text(s):
    """LaTeX inline text to HTML. Works from the innermost command outwards."""
    s = html.escape(re.sub(r"\s+", " ", s).strip(), quote=False)
    s = re.sub(r"\\(small|scshape|vspace\{[^{}]*\})\s*", "", s)
    s = re.sub(r"\\([%$#_])", r"\1", s.replace("$|$", "|").replace("\\&amp;", "&amp;"))
    rules = [(r"\\href\{([^{}]*)\}\{([^{}]*)\}", r'<a href="\1">\2</a>'),
             (r"\\textbf\{([^{}]*)\}", r"<strong>\1</strong>"),
             (r"\\(?:textit|emph)\{([^{}]*)\}", r"<em>\1</em>"),
             (r"\\underline\{([^{}]*)\}", r"\1")]
    before = None
    while before != s:
        before = s
        for pattern, new in rules:
            s = re.sub(pattern, new, s)
    left = re.search(r"\\[A-Za-z]+", s)
    if left:
        raise ValueError("unhandled LaTeX command " + left.group())
    parts = re.split(r"(<[^>]*>)", s)  # leave link addresses alone
    for i in range(0, len(parts), 2):
        for a, b in (("---", "—"), ("--", "–"), ("~", " "), ("``", "“"), ("''", "”"), ("'", "’")):
            parts[i] = parts[i].replace(a, b)
    return "".join(parts)


def args(s, i, n):
    """The next n {...} arguments as HTML."""
    out = []
    for _ in range(n):
        a, i = group(s, i)
        out.append(text(a))
    return out


def parse(tex):
    """Return [{title, skills, entries}], one per resume section."""
    if "\\begin{document}" not in tex:
        raise ValueError("no \\begin{document} in the resume")
    body = tex.split("\\begin{document}", 1)[1]
    body = re.sub(r"(?<!\\)%(?!web(?:-\w+)?:).*", "", body)  # drop comments, keep %web: lines
    sections = []
    for part in body.split("\\section")[1:]:
        title, end = group(part, 0)
        rest = part[end:]
        heads = list(re.finditer(r"\\(resumeSubheading|resumeProjectHeading)(?=\s*\{)", rest))
        skills = [] if heads else [
            (text(k), text(v))
            for k, v in re.findall(r"\\textbf\{([^{}]*):\}(.*?)(?=\\\\|\n\s*\})", rest, re.S)]
        ends = [h.start() for h in heads[1:]] + [len(rest)]
        entries = [entry(h.group(1), rest[h.end():stop]) for h, stop in zip(heads, ends)]
        if not entries and not skills:
            raise ValueError("nothing readable in section " + title)
        sections.append({"title": text(title), "skills": skills, "entries": entries})
    if not sections:
        raise ValueError("no sections found; has the resume template changed?")
    return sections


def entry(kind, block):
    """One job, degree or project."""
    web = {k: html.escape(v.strip(), quote=False) for k, v in re.findall(r"%(web(?:-\w+)?):(.*)", block)}
    block = re.sub(r"%web.*", "", block)
    if kind == "resumeSubheading":
        org, place, role, dates = args(block, 0, 4)
    else:
        (role, dates), org, place = args(block, 0, 2), "", ""
    items = [args(block, m.end(), 1)[0] for m in re.finditer(r"\\resumeItem(?=\s*\{)", block)]
    return {"org": org, "place": place, "role": role, "dates": dates, "items": items, "web": web}


def cv(sections):
    """The full CV: employer and dates on one line, role and place on the next."""
    out = []
    for s in sections:
        out.append('<section class="cv-section"><h2>%s</h2>' % s["title"])
        if s["skills"]:
            rows = "".join("<div><dt>%s</dt><dd>%s</dd></div>" % row for row in s["skills"])
            out.append('<dl class="cv-skills">%s</dl>' % rows)
        for e in s["entries"]:
            lines = [("h3", "", e["org"] or e["role"]), ("p", "cv-dates", short_dates(e["dates"]))]
            if e["org"]:  # a project has only a name and dates
                lines += [("p", "cv-role", e["role"]), ("p", "cv-place", e["place"])]
            out.append('<article class="cv-item">')
            out += ['<%s%s>%s</%s>' % (tag, ' class="%s"' % name if name else "", text, tag) for tag, name, text in lines]
            if e["items"]:
                out.append("<ul>%s</ul>" % "".join("<li>%s</li>" % i for i in e["items"]))
            out.append("</article>")
        out.append("</section>")
    return "\n".join(out)


def short_dates(dates):
    """April 2026 becomes Apr 2026, and Summer 2022, Summer 2023 becomes Summer 2022, 2023."""
    dates = re.sub(r"\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]+(?= \d)", r"\1", dates)
    return re.sub(r"\b(\w+) (\d{4}), \1 (?=\d{4})", r"\1 \2, ", dates)


def cards(sections, title, show):
    """Homepage cards for one section. Cards after the first `show` start hidden."""
    found = [s for s in sections if s["title"] == title]
    if not found:
        raise ValueError("the homepage wants a resume section called " + title)
    out = []
    for n, e in enumerate(found[0]["entries"]):
        web = e["web"]
        blurb = web.get("web") or (e["items"] or [""])[0]
        tags = [t.strip() for t in web.get("web-tags", "").split(",") if t.strip()]
        out.append('<div class="card%s">' % (" card-extra" if n >= show else ""))
        out.append("<h3>%s</h3>" % web.get("web-title", e["role"]))
        out.append('<p class="card-meta"><strong>%s</strong> <span>%s</span></p>' % (e["org"], short_dates(e["dates"])))
        out.append('<p>%s</p>' % blurb)
        if tags:
            out.append('<p>%s</p>' % " ".join('<span class="card-tag">%s</span>' % t for t in tags))
        out.append("</div>")
    return "\n".join(out)
