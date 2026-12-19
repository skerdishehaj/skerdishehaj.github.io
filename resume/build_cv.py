"""Rebuild Skerdian Shehaj's one-page CV (ReportLab, matching the original style)."""
import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_RIGHT
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

import os
# Static instances cut from the site's variable Geist (fonts/*.woff2); dir passed as argv[2] or $CV_FONTS
F = (sys.argv[2] if len(sys.argv) > 2 else os.environ.get("CV_FONTS", "fonts")).rstrip("/") + "/"
pdfmetrics.registerFont(TTFont("DV", F + "Geist-Regular.ttf"))
pdfmetrics.registerFont(TTFont("DVB", F + "Geist-SemiBold.ttf"))
from reportlab.pdfbase.pdfmetrics import registerFontFamily
registerFontFamily("DV", normal="DV", bold="DVB", italic="DV", boldItalic="DVB")

INK = HexColor("#10131a"); GREEN = HexColor("#5a46dc"); MUTED = HexColor("#5a6275"); LINE = HexColor("#d5d9e4")
G = "#5a46dc"

def S(name, **kw):
    base = dict(fontName="DV", fontSize=9.2, leading=12.6, textColor=INK)
    base.update(kw)
    return ParagraphStyle(name, **base)

name = S("name", fontName="DVB", fontSize=25, leading=29)
role = S("role", fontSize=11.5, leading=15, textColor=GREEN)
contact = S("contact", fontSize=8.3, leading=12, textColor=MUTED)
h = S("h", fontName="DVB", fontSize=9, leading=12, textColor=GREEN)
body = S("body")
bullet = S("bullet", leftIndent=10, firstLineIndent=-7, leading=12.6, spaceAfter=1.6)
item = S("item", fontName="DVB", fontSize=9.8, leading=13)
date = S("date", fontSize=8.3, textColor=MUTED, alignment=TA_RIGHT)
sub = S("sub", fontSize=8.3, leading=11.5, textColor=MUTED)
skill = S("skill", leading=13.4)

W = A4[0] - 2 * 52

def link(url, text):
    return f'<a href="{url}" color="{G}">{text}</a>'

def section(title):
    return [Spacer(1, 5), Paragraph(title, h), Spacer(1, 2),
            HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6)]

def row(left, right):
    t = Table([[Paragraph(left, item), Paragraph(right, date)]], colWidths=[W * 0.72, W * 0.28])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "BOTTOM"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    return t

sep = '&nbsp;&nbsp;|&nbsp;&nbsp;'
story = [
    Paragraph("SKERDIAN SHEHAJ", name),
    Paragraph("Java Backend Developer | API &amp; Data Integration | AI-Assisted Development", role),
    Spacer(1, 6),
    Paragraph(f"Tirana, Albania{sep}{link('mailto:skerdianshehaj@gmail.com', 'skerdianshehaj@gmail.com')}{sep}+355 69 302 7148", contact),
    Paragraph(sep.join([link("https://github.com/skerdishehaj", "github.com/skerdishehaj"),
                        link("https://www.linkedin.com/in/skerdianshehaj/", "linkedin.com/in/skerdianshehaj"),
                        link("https://www.skerdi.tech", "www.skerdi.tech")]), contact),
]

story += section("PROFILE")
story.append(Paragraph(
    "Java backend developer with <b>3+ years of experience</b> at CData Software building JDBC drivers and API "
    "integrations. Develops SQL interfaces for external data sources, optimizes data processing, and delivers "
    "maintainable backend features. Builds with AI coding agents and LLM workflows; holds AI credentials from <b>Anthropic</b> and "
    "<b>IBM</b> (agentic AI, RAG, prompt engineering). Professional Master's in Software "
    "Engineering with a GPA of <b>10.0/10</b>.", body))

story += section("PROFESSIONAL EXPERIENCE")
story.append(row("Software Developer | CData Software", "April 2023 - Present"))
story.append(Spacer(1, 3))
for b in [
    "Develop JDBC drivers and connectors that expose REST, SOAP, and OData API data through a standard SQL interface.",
    "Implement batch inserts and updates, tables and views, stored procedures, and server-side and client-side filtering.",
    "Improved join-processing performance by <b>40%</b> by developing a custom joining algorithm.",
    "Implement parallel data processing with configurable thread counts to improve driver efficiency.",
    "Work on integrations for SharePoint, Microsoft Graph, HubSpot, ServiceNow, and Azure Cosmos DB.",
    "Diagnose pagination, association, permission, and metadata issues; review code and apply design patterns to keep Java changes maintainable.",
]:
    story.append(Paragraph("- " + b, bullet))

story += section("TECHNICAL SKILLS")
for k, v in [
    ("Backend", "Java, Spring / Spring Boot, JDBC, SQL, OOP, design patterns"),
    ("APIs &amp; data", "REST, SOAP, OData, relational databases, CRM integrations"),
    ("AI &amp; agents", "AI coding agents, LLM tooling, prompt engineering, RAG, automation, generative AI"),
    ("Tools &amp; frontend", "Git, Docker, Jira, JavaScript, React, HTML/CSS"),
    ("Languages", "Albanian (native), English (fluent)"),
]:
    story.append(Paragraph(f"<b>{k}:</b> {v}", skill))

story += section("CERTIFICATIONS")
cl = "https://academy.claude.com/verify/"
cr = "https://www.credly.com/badges/"
story.append(row("Anthropic | Claude Academy", "Dec 2026"))
story.append(Paragraph(", ".join([
    link(cl + "56e0632fc2006ae30bd4938b3fbb0867", "Claude Code 101"),
    link(cl + "4c6d77f2b93099da3bba876fbb188e02", "Introduction to Claude Cowork"),
    link(cl + "8bcf29391cc84e6e84a196cfc1a98c8f", "Claude 101")]), body))
story.append(Spacer(1, 5))
story.append(row("IBM SkillsBuild", "Dec 2026"))
story.append(Paragraph(", ".join([
    link(cr + "fb1521d4-08de-4987-9484-b4c916797a31", "Make Agentic AI Work for You"),
    link(cr + "78a2e0e3-2b06-40fc-9963-92f52a0e0acc", "Craft Precise Prompts for AI Models"),
    link(cr + "9784e531-111f-48bc-be42-bb65a302dbcd", "AI Fundamentals: Foundations for Understanding AI"),
    link(cr + "34651a34-529c-4300-8e3a-61768ba13ca4", "AI Literacy")]), body))

story += section("SELECTED PROJECTS")
story.append(Paragraph("E-commerce Microservices | Java, Spring Boot, Spring Cloud, Docker", item))
story.append(Paragraph("Microservices for customer, product, order, payment, and notification domains, with an API gateway and service discovery. "
                       + link("https://github.com/skerdishehaj/e-commerce-microservice-app", "View source"), body))
story.append(Spacer(1, 4))
story.append(Paragraph("The Wild Oasis | React, React Query | Practice project", item))
story.append(Paragraph("React practice app for hotel bookings, cabin management, guest check-in, and dashboards. "
                       + link("https://github.com/skerdishehaj/the-wild-oasis", "View source"), body))
story.append(Spacer(1, 4))
story.append(Paragraph("WorldWise | React, Leaflet, React Router | Practice project", item))
story.append(Paragraph("React app with interactive maps, client-side routing, and a local data API. "
                       + link("https://github.com/skerdishehaj/world-wise", "View source"), body))

story += section("EDUCATION")
story.append(row("Professional Master's in Software Engineering", "Oct 2023 - Jul 2024"))
story.append(Paragraph("Faculty of Information Technology, Polytechnic University of Tirana | <b>GPA: 10.0/10</b> &nbsp;·&nbsp; "
                       "With Lufthansa Industry Solutions. Thesis: Microservices Architecture utilizing the Spring Ecosystem.", sub))
story.append(Spacer(1, 5))
story.append(row("Bachelor's in Computer Engineering", "Oct 2020 - Jul 2023"))
story.append(Paragraph("Faculty of Information Technology, Polytechnic University of Tirana | <b>GPA: 9.7/10</b>", sub))

doc = SimpleDocTemplate(sys.argv[1], pagesize=A4, leftMargin=52, rightMargin=52, topMargin=34, bottomMargin=26,
                        title="Skerdian Shehaj - Java Backend Developer",
                        subject="Professional resume - Java, SQL, JDBC, API integration and AI-assisted development",
                        author="Skerdian Shehaj")
doc.build(story)
