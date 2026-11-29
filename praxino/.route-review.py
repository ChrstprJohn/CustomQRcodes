from html.parser import HTMLParser
from pathlib import Path
import json
import os
import re
from urllib.parse import urlsplit


VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
FOLDER = Path(os.environ.get('PRAXINO_REFERENCE_TEMP', os.environ['TEMP'])) / 'praxino-template-routes-1191'


class Node:
    def __init__(self, tag, attrs=()):
        self.tag, self.attrs, self.children = tag, dict(attrs), []

    def all(self):
        yield self
        for child in self.children:
            if isinstance(child, Node):
                yield from child.all()

    def text(self):
        if self.tag in ('style', 'script'):
            return ''
        if self.tag == 'br':
            return '\n'
        return ''.join(child.text() if isinstance(child, Node) else child for child in self.children)

    def named(self, name):
        return next((node for node in self.all() if node.attrs.get('data-framer-name') == name), None)

    def tags(self, *names):
        return [node for node in self.all() if node.tag in names]


class Tree(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.root = Node('root')
        self.stack = [self.root]
        self.feed(path.read_text(encoding='UTF-8'))

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, attrs))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def source(name):
    return Tree(FOLDER / (name.replace('/', '--') + '.html')).root


if __name__ == '__main__':
    assets = {}

    def asset(node, name):
        url = urlsplit(node.attrs['src'])
        assert url.scheme == 'https' and url.hostname == 'framerusercontent.com' and url.path.startswith('/images/')
        filename = name + '.webp'
        assets[filename] = url._replace(query='').geturl()
        return filename

    def values(node, *tags):
        return [match.text().strip() for match in node.tags(*tags)]

    def slug(link):
        return link.attrs['href'].rsplit('/', 1)[-1]

    projects = {}
    for card in source('work').named('Grid').tags('a'):
        key = slug(card)
        entry = source('work/' + key)
        facts = values(entry.named('Hero'), 'p')
        overview = entry.named('Overview')
        cover = 'archive-' + key + '.jpg' if key in ('red-weather', 'slow-burn', 'weightless', 'green-room') else asset(card.tags('img')[0], 'wide-' + key)
        projects[key] = dict(
            wide=cover,
            line=facts[1],
            client=facts[3], style=facts[5], year=facts[7], location=facts[9],
            summary=values(overview, 'h3')[0],
            paragraphs=values(overview, 'p')[1:],
            gallery=[asset(image, f'{key}-still-{i + 1}') for i, image in enumerate(entry.named('Gallery').tags('img'))],
        )

    articles = {}
    for card in source('journal').named('Entries').tags('a'):
        key = slug(card)
        entry = source('journal/' + key)
        head = entry.named('Header')
        _, category, date = values(head, 'p')[:3]
        articles[key] = dict(
            title=values(head, 'h2')[0], category=category, date=date,
            deck=values(head, 'h3')[0],
            cover=asset(entry.named('Cover').tags('img')[0], key),
            body=[[node.tag, node.text().strip()] for node in entry.named('Body').tags('p', 'h2', 'h3', 'blockquote')],
        )

    studio = source('studio')
    rule_images = [asset(image, f'studio-rule-{i + 1}') for i, image in enumerate(studio.named('Principles').tags('img')[1:])]
    assert len(projects) == 12 and len(articles) == 8 and len(rule_images) == 4
    Path('src/route-content.json').write_text(json.dumps(dict(projects=projects, articles=articles, ruleImages=rule_images), indent=2, ensure_ascii=False) + '\n', encoding='UTF-8')
    Path('.route-assets.json').write_text(json.dumps(assets), encoding='UTF-8')
    print(f'{len(projects)} projects, {len(articles)} articles, {len(assets)} image files')
