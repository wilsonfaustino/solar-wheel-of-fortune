import { useNameStore } from '../stores/useNameStore';
import type { NameList } from '../types/name';
import { exportListToJSON, parseSharedList } from './shareList';

const list: NameList = {
  id: 'list-1',
  title: 'Squad A',
  names: [
    {
      id: 'n1',
      value: 'ALICE',
      weight: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      lastSelectedAt: '2026-02-01T00:00:00.000Z',
      selectionCount: 3,
      isExcluded: true,
    },
  ],
  cycles: [{ id: 'c1', name: 'Q1', start: '2026-01-01', end: '2026-03-31', cooldownWeeks: 2 }],
  events: [{ id: 'e1', name: 'Demo', start: '2026-02-10', end: '2026-02-11' }],
  history: [
    {
      id: 'r1',
      nameId: 'n1',
      nameValue: 'ALICE',
      listId: 'list-1',
      timestamp: '2026-02-01T00:00:00.000Z',
      selectionMethod: 'wheel',
    },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

let capturedContent = '';

class MockBlob {
  constructor(parts: string[]) {
    capturedContent = parts[0];
  }
}

function captureExport(options?: Parameters<typeof exportListToJSON>[1]): string {
  vi.stubGlobal('Blob', MockBlob);
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  exportListToJSON(list, options);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  return capturedContent;
}

describe('shareList', () => {
  it('round-trips names, cycles and events', () => {
    const parsed = parseSharedList(captureExport());

    expect(parsed.title).toBe('Squad A');
    expect(parsed.names.map((name) => name.value)).toEqual(['ALICE']);
    expect(parsed.cycles[0]).toMatchObject({ name: 'Q1', cooldownWeeks: 2 });
    expect(parsed.events[0]).toMatchObject({ name: 'Demo', start: '2026-02-10' });
  });

  it('writes the same share text as before dates became ISO strings', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-04T10:00:00Z'));
    const content = captureExport();
    vi.useRealTimers();

    expect(content).toBe(`{
  "metadata": {
    "exportDate": "2026-03-04T10:00:00.000Z",
    "format": "name-list-v2",
    "includesState": true
  },
  "list": {
    "title": "Squad A",
    "names": [
      {
        "value": "ALICE",
        "weight": 1,
        "isExcluded": true,
        "selectionCount": 3,
        "lastSelectedAt": "2026-02-01T00:00:00.000Z"
      }
    ],
    "cycles": [
      {
        "id": "c1",
        "name": "Q1",
        "start": "2026-01-01",
        "end": "2026-03-31",
        "cooldownWeeks": 2
      }
    ],
    "events": [
      {
        "id": "e1",
        "name": "Demo",
        "start": "2026-02-10",
        "end": "2026-02-11"
      }
    ],
    "history": [
      {
        "nameValue": "ALICE",
        "timestamp": "2026-02-01T00:00:00.000Z",
        "selectionMethod": "wheel"
      }
    ]
  }
}`);
  });

  it('keeps selection state and the list history', () => {
    const parsed = parseSharedList(captureExport());

    expect(parsed.names[0]).toMatchObject({ selectionCount: 3, isExcluded: true });
    expect(parsed.names[0].lastSelectedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(parsed.history.map((record) => record.nameValue)).toEqual(['ALICE']);
  });

  it('drops selection state and history when not included', () => {
    const parsed = parseSharedList(captureExport({ includeState: false }));

    expect(parsed.names[0]).toMatchObject({
      selectionCount: 0,
      isExcluded: false,
      lastSelectedAt: null,
    });
    expect(parsed.history).toEqual([]);
  });

  it('reads v1 files with plain name strings', () => {
    const v1 = JSON.stringify({
      metadata: { exportDate: '2026-01-01T00:00:00.000Z', format: 'name-list-v1' },
      list: { title: 'Legacy', names: ['ALICE'], cycles: [], events: [] },
    });

    const parsed = parseSharedList(v1);

    expect(parsed.names[0]).toMatchObject({ value: 'ALICE', selectionCount: 0, isExcluded: false });
    expect(parsed.history).toEqual([]);
  });

  it('imports an older v2 file that still holds categoryId, sessionId and spinDuration', () => {
    const file = JSON.stringify({
      metadata: { format: 'name-list-v2', includesState: true },
      list: {
        title: 'Older',
        names: [{ value: 'ALICE', weight: 1, selectionCount: 1, categoryId: null }],
        cycles: [],
        events: [],
        history: [
          {
            nameValue: 'ALICE',
            timestamp: '2026-02-01T00:00:00.000Z',
            sessionId: '',
            spinDuration: 0,
            selectionMethod: 'wheel',
          },
        ],
      },
    });

    const parsed = parseSharedList(file);

    expect(parsed.names).toHaveLength(1);
    expect(parsed.names[0]).not.toHaveProperty('categoryId');
    expect(parsed.history).toEqual([
      { nameValue: 'ALICE', timestamp: '2026-02-01T00:00:00.000Z', selectionMethod: 'wheel' },
    ]);

    useNameStore.getState().importList(parsed);
    const imported = useNameStore.getState().lists.find((entry) => entry.title === 'Older');
    expect(imported?.names.map((name) => name.value)).toEqual(['ALICE']);
    expect(imported?.history.map((record) => record.nameValue)).toEqual(['ALICE']);
    expect(JSON.stringify(imported)).not.toMatch(/categoryId|sessionId|spinDuration/);
  });

  it('rejects files that are not shared lists', () => {
    expect(() => parseSharedList('{"foo":1}')).toThrow('Unrecognized list file');
  });

  it('rejects a known format whose names are not an array', () => {
    const file = JSON.stringify({ metadata: { format: 'name-list-v2' }, list: { names: 'ALICE' } });

    expect(() => parseSharedList(file)).toThrow('Unrecognized list file');
  });

  it('fills defaults for a partial v2 file', () => {
    const file = JSON.stringify({
      metadata: { format: 'name-list-v2' },
      list: { title: '', names: [{ value: ' bob ' }], history: 'not-a-list' },
    });

    const parsed = parseSharedList(file);

    expect(parsed).toMatchObject({
      title: 'Imported List',
      includesState: false,
      cycles: [],
      events: [],
      history: [],
    });
    expect(parsed.names).toEqual([
      expect.objectContaining({
        value: 'BOB',
        weight: 1,
        selectionCount: 0,
        isExcluded: false,
        lastSelectedAt: null,
      }),
    ]);
  });

  it('normalizes imported dates so the same instant has one spelling', () => {
    const file = JSON.stringify({
      metadata: { format: 'name-list-v2', includesState: true },
      list: {
        names: [{ value: 'ALICE', lastSelectedAt: '2026-02-01T01:00:00+01:00' }],
        history: [{ nameValue: 'ALICE', timestamp: '2026-02-01T00:00:00Z' }],
      },
    });

    const parsed = parseSharedList(file);

    expect(parsed.names[0].lastSelectedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(parsed.history[0].timestamp).toBe('2026-02-01T00:00:00.000Z');
  });

  it('rejects a file with a history timestamp that is not a date', () => {
    const file = JSON.stringify({
      metadata: { format: 'name-list-v2' },
      list: { names: ['ALICE'], history: [{ nameValue: 'ALICE', timestamp: 'yesterday' }] },
    });

    expect(() => parseSharedList(file)).toThrow('Invalid timestamp: yesterday');
  });

  it('skips name entries without a usable value', () => {
    const file = JSON.stringify({
      metadata: { format: 'name-list-v2' },
      list: { names: [null, { value: 42 }, { value: '   ' }, { value: 'x'.repeat(101) }, 'ok'] },
    });

    expect(parseSharedList(file).names.map((name) => name.value)).toEqual(['OK']);
  });
});
