#!/usr/bin/env python3
"""Compare exact copy and destinations independent of HTML tag dressing.

Default compares body source, including both responsive navs, hidden FAQ
answers, and every card. New review-only or mesh UI must be explicitly
marked with data-audit-addon (and is enumerated, not excluded silently).
DOM normalization is whitespace-only; accents, punctuation, wording, order,
duplication and queries must remain identical. Compare runtime interactions
and breakpoint visibility in a browser separately.
"""
from argparse import ArgumentParser
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path
import re
import sys

from lxml import html
from lxml.html import HtmlElement

_BLOCK = set("address article aside blockquote button caption dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr legend li main nav ol p section summary table tbody td th thead tr ul".split())
_EXCLUDE = {"script", "style", "template", "symbol"}
_META = ('description','keywords','og:title','og:description')
_DYNAMIC = ('rate','desc','multi')
_SKIP_ATTR = 'data-audit-addon'

def text_norm(value):
    return re.sub(r'\s+', ' ', value).strip()

def walk(e, allow_addons=False):
    if not isinstance(e.tag, str) or e.tag in _EXCLUDE or (allow_addons and _SKIP_ATTR in e.attrib):
        return
    if e.tag in _BLOCK or e.tag == 'br':
        yield ' '
    if e.text:
        yield e.text
    for x in e:
        yield from walk(x, allow_addons)
        if x.tail:
            yield x.tail
    if e.tag in _BLOCK:
        yield ' '

def text_value(e, allow_addons=False):
    return text_norm(''.join(walk(e, allow_addons)))

def included(e, allow_addons):
    return not allow_addons or (not e.get(_SKIP_ATTR) and _SKIP_ATTR not in e.attrib and not e.xpath('ancestor::*[@data-audit-addon]'))

def scan(path, allow_addons=False):
    doc = html.document_fromstring(Path(path).read_bytes(),parser=html.HTMLParser(encoding='utf-8'))
    body = doc.xpath('/html/body')[0]
    meta={}
    for k in _META:
        got=doc.xpath(f'/html/head/meta[@property="{k}" or @name="{k}"]/@content')
        if got:
            meta[k]=got
    links=Counter((text_value(e,allow_addons),e.get('href') or e.get('data-original-href')) for e in body.xpath('.//a[@href or @data-original-href]') if included(e,allow_addons))
    active_tel=body.xpath('.//a[starts-with(@href,"tel:")]/@href')
    inert_tel=body.xpath('.//a[starts-with(@data-original-href,"tel:") and @aria-disabled="true" and not(@href)]/@data-original-href')
    form=[(text_value(e,allow_addons),tuple(e.get('data-'+k) for k in _DYNAMIC)) for e in body.xpath('.//*[@data-rate or @data-desc or @data-multi]') if included(e,allow_addons)]
    title=text_value(doc.xpath('/html/head/title')[0])
    alt=Counter(e.get('alt') for e in body.xpath('.//img[@alt]') if e.get('alt') and included(e,allow_addons))
    addons=[(e.get(_SKIP_ATTR),text_value(e),e.xpath('.//a[@href]/@href')) for e in body.xpath('.//*[@data-audit-addon and not(ancestor::*[@data-audit-addon])]')]
    return dict(copy=text_value(body,allow_addons),links=links,data=form,title=title,meta=meta,alt=alt,addons=addons,active_tel=active_tel,inert_tel=inert_tel)

def show_diff(a,b):
    left,right=a.split(),b.split()
    errors=0
    for code,i,j,k,l in SequenceMatcher(a=left,b=right,autojunk=False).get_opcodes():
        if code!='equal':
            print(f'Copy {code}: {" ".join(left[max(0,i-3): i])} [{ " ".join(left[i:j]) }] -> [{ " ".join(right[k:l]) }] {" ".join(left[j:j+3])}')
            errors+=1
    return errors

def compare(src,dst):
    a=scan(src)
    b=scan(dst,True)
    issues=show_diff(a['copy'],b['copy'])
    for key in ('links','data','title','meta','alt'):
        if a[key]!=b[key]:
            if isinstance(a[key],Counter):
                print(f'{key} lost: {a[key]-b[key]}; added: {b[key]-a[key]}')
            else:
                print(f'{key} was {a[key]}, now {b[key]}')
            issues+=1
    if b['active_tel'] or Counter(b['inert_tel']) != Counter(a['active_tel']):
        print('Unsafe or missing unverified telephone exception')
        issues+=1
    if b['addons']: print('Additions requiring separate approval/review:',b['addons'])
    print(f'{len(a["copy"].split())} words, {sum(a["links"].values())} links, {len(a["data"])} dynamic data rows; {issues} issue(s)')
    return bool(issues)

if __name__=='__main__':
    p=ArgumentParser(description=__doc__)
    p.add_argument('source')
    p.add_argument('candidate')
    a=p.parse_args()
    sys.exit(compare(a.source,a.candidate))
