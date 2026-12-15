#!/usr/bin/env node
// 실제 GitBook에서 시험할 비공개 스페이스를 만든다. 개발용이며 배포하지 않는다.
// 스킬과 달리 GitBook에 쓰며, `gblc-test`로 시작하는 스페이스만 고친다. 절차는 docs/maintenance.md.
import { parseArgs } from 'node:util';
import { crc32, deflateSync } from 'node:zlib';
import { cliCredentials } from '../skill/scripts/gitbook.mjs';
import { parseSpace } from '../skill/scripts/lib.mjs';

const USAGE = `사용법
  test-space.mjs create [조직 URL|ID]       시험 스페이스를 새로 만든다 (조직이 하나면 생략)
  test-space.mjs open <스페이스 URL>        삭제 대상 초안을 '열림'으로 바꾼다
  test-space.mjs ref <스페이스 URL> [파일명] 열린 Change Request의 본문에 이미지를 넣는다 (파일명이 없으면 되돌린다)`;

const PREFIX = 'gblc-test';
const PAGE = '시험 페이지';
const TARGET = '시험 대상: 이미지 삭제';
const BODY_IMAGE = 'a-used-in-body.png';
const DRAFT_IMAGE = 'b-used-in-other-cr.png';
// 이름과 색. 색이 달라야 파일 내용이 서로 다르다.
const IMAGES = [
  [BODY_IMAGE, [220, 40, 40]],
  [DRAFT_IMAGE, [40, 90, 220]],
  ['u1.png', [30, 160, 70]],
  ['u2.png', [240, 170, 0]],
  ['u3.png', [130, 60, 180]],
  ['u4.png', [0, 160, 170]],
  ['u5.png', [230, 90, 160]],
  ['u6.png', [90, 90, 90]],
];

/** 한 가지 색으로 채운 48x48 PNG. */
function png(rgb) {
  const size = 48;
  const uint32 = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    return Buffer.concat([uint32(data.length), body, uint32(crc32(body))]);
  };
  const header = Buffer.concat([uint32(size), uint32(size), Buffer.from([8, 2, 0, 0, 0])]);
  const row = Buffer.from([0, ...Array(size).fill(rgb).flat()]);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(Array(size).fill(row)))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

let credentials;
/** 쓰기 요청은 두 번 적용될 수 있으므로 다시 시도하지 않는다. */
async function call(method, path, body) {
  const { endpoint, authorization } = await (credentials ??= cliCredentials());
  const response = await fetch(`${endpoint}/v1/${path}`, {
    method,
    headers: { authorization, 'user-agent': 'gitbook-library-cleaner', 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`GitBook 요청 실패 (${response.status}): ${method} ${path}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}

const changes = (spaceId, cr, list) =>
  call('POST', `spaces/${spaceId}/change-requests/${cr.id}/content?compat=false`, { changes: list });
const newRequest = (spaceId, subject) => call('POST', `spaces/${spaceId}/change-requests`, { subject });
const pageDocument = (fileIds) => ({
  markdown: ['아래 이미지는 계속 보여야 합니다.', ...fileIds.map((id) => `![시험 이미지](/files/${id})`)].join('\n\n') + '\n',
});

async function organizationId(input) {
  if (input) return /\/o\/([A-Za-z0-9_-]+)/.exec(input)?.[1] ?? input;
  const { items } = await call('GET', 'orgs');
  if (items.length === 1) return items[0].id;
  throw new Error(`조직을 지정하세요:\n${items.map((o) => `  ${o.id}  ${o.title}`).join('\n')}`);
}

async function create(input) {
  const organization = await organizationId(input);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const space = await call('POST', `orgs/${organization}/spaces`, {
    title: `${PREFIX}-${stamp}`,
    language: 'ko',
    empty: true,
  });
  console.log(`스페이스를 만들었습니다: ${space.title}\n${space.urls.app}`);

  // 파일이 본문에 병합돼 있어야 삭제 대상 Change Request의 Library에 모두 나타난다.
  const setup = await newRequest(space.id, '시험 준비: 이미지 올리기');
  await changes(space.id, setup, [
    {
      operation: 'insert_files',
      files: IMAGES.map(([name, rgb]) => ({
        ref: name,
        name,
        contentType: 'image/png',
        base64: png(rgb).toString('base64'),
      })),
    },
    {
      operation: 'insert_page',
      title: PAGE,
      document: { markdown: `# ${PAGE}\n\n아래 이미지는 계속 보여야 합니다.\n\n![시험 이미지](./${BODY_IMAGE})\n` },
    },
  ]);
  const merged = await call('POST', `spaces/${space.id}/change-requests/${setup.id}/merge`);
  if (merged.result !== 'merge') throw new Error(`준비용 Change Request 병합 결과가 예상과 다릅니다: ${merged.result}`);

  const target = await newRequest(space.id, TARGET);
  const draft = await newRequest(space.id, '시험: 더 최신 초안');
  const files = await fileIds(space.id, draft);
  await changes(space.id, draft, [
    { operation: 'insert_page', title: '초안 전용 페이지', document: pageDocument([files.get(DRAFT_IMAGE)]) },
  ]);

  console.log(`삭제 대상: Change Request #${target.number} (초안)
더 최신 초안: Change Request #${draft.number} (${DRAFT_IMAGE} 사용)
지금 검사하면 #${draft.number}, open 명령 뒤에 검사하면 #${target.number}가 선택되고 후보는 6개입니다.`);
}

async function testSpace(input) {
  const space = await call('GET', `spaces/${parseSpace(input ?? '')}`);
  if (!space.title.startsWith(PREFIX)) throw new Error(`시험 스페이스(${PREFIX}…)가 아니므로 고치지 않습니다: ${space.title}`);
  return space;
}

async function requests(spaceId, status) {
  return (await call('GET', `spaces/${spaceId}/change-requests?status=${status}&limit=100`)).items;
}

async function fileIds(spaceId, cr) {
  const { items } = await call('GET', `spaces/${spaceId}/change-requests/${cr.id}/content/files?limit=100`);
  return new Map(items.map((f) => [f.name, f.id]));
}

async function open(input) {
  const space = await testSpace(input);
  const target = (await requests(space.id, 'draft')).find((cr) => cr.subject === TARGET);
  if (!target) throw new Error(`'${TARGET}' 초안이 없습니다`);
  await call('PATCH', `spaces/${space.id}/change-requests/${target.id}`, { status: 'open' });
  console.log(`Change Request #${target.number}를 열었습니다.`);
}

async function ref(input, name) {
  const space = await testSpace(input);
  const [target, ...rest] = await requests(space.id, 'open');
  if (!target || rest.length) throw new Error('열린 Change Request가 하나여야 합니다. open 명령을 먼저 실행하세요.');
  const files = await fileIds(space.id, target);
  const names = [BODY_IMAGE, ...(name ? [name] : [])];
  const missing = names.filter((n) => !files.has(n));
  if (missing.length) throw new Error(`Change Request에 없는 파일입니다: ${missing.join(', ')}`);
  const { pages } = await call('GET', `spaces/${space.id}/change-requests/${target.id}/content`);
  const page = pages.find((p) => p.title === PAGE);
  if (!page) throw new Error(`'${PAGE}'가 없습니다`);
  await changes(space.id, target, [
    { operation: 'update_page', page: page.id, document: pageDocument(names.map((n) => files.get(n))) },
  ]);
  console.log(`Change Request #${target.number} 본문의 이미지: ${names.join(', ')}`);
}

try {
  const [command, first, second] = parseArgs({ allowPositionals: true }).positionals;
  if (command === 'create') await create(first);
  else if (command === 'open' && first) await open(first);
  else if (command === 'ref' && first) await ref(first, second);
  else {
    console.log(USAGE);
    process.exitCode = 2;
  }
} catch (error) {
  console.error(`오류: ${error.message}`);
  process.exitCode = error.code === 'LOGIN_REQUIRED' ? 3 : 1;
}
