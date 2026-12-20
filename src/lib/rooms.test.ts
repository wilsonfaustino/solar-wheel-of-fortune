const mocks = vi.hoisted(() => {
  const channel = {
    on: vi.fn(),
    subscribe: vi.fn(),
    send: vi.fn(),
  };
  return {
    channel,
    rpc: vi.fn(),
    removeChannel: vi.fn(),
    isSupabaseConfigured: true,
  };
});

vi.mock('./supabase', () => ({
  get supabase() {
    return mocks.isSupabaseConfigured
      ? { rpc: mocks.rpc, channel: () => mocks.channel, removeChannel: mocks.removeChannel }
      : null;
  },
}));

import { createRoom, getRoom, openRoomChannel, saveRoom } from './rooms';

const EMPTY_DATA = { lists: [] };
const ROOM = { id: 'room-1', version: 1, data: EMPTY_DATA };

describe('rooms', () => {
  beforeEach(() => {
    mocks.isSupabaseConfigured = true;
    mocks.rpc.mockReset();
    mocks.channel.on.mockReset().mockReturnValue(mocks.channel);
    mocks.channel.subscribe.mockReset().mockReturnValue(mocks.channel);
    mocks.channel.send.mockReset().mockResolvedValue('ok');
    mocks.removeChannel.mockReset().mockResolvedValue('ok');
  });

  it('creates a room and returns its row', async () => {
    mocks.rpc.mockResolvedValue({ data: [ROOM], error: null });

    await expect(createRoom(EMPTY_DATA)).resolves.toEqual(ROOM);
    expect(mocks.rpc).toHaveBeenCalledWith('create_room', { room_data: EMPTY_DATA });
  });

  it('throws when create_room returns no row', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });

    await expect(createRoom(EMPTY_DATA)).rejects.toThrow('create_room returned no row');
  });

  it('returns null for an unknown room', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });

    await expect(getRoom('missing')).resolves.toBeNull();
    expect(mocks.rpc).toHaveBeenCalledWith('get_room', { room_id: 'missing' });
  });

  it('saves with the base version', async () => {
    mocks.rpc.mockResolvedValue({ data: [{ ...ROOM, version: 2 }], error: null });

    await expect(saveRoom('room-1', EMPTY_DATA, 1)).resolves.toMatchObject({ version: 2 });
    expect(mocks.rpc).toHaveBeenCalledWith('save_room', {
      room_id: 'room-1',
      room_data: EMPTY_DATA,
      base_version: 1,
    });
  });

  const LIST_DATE = '2026-01-01T00:00:00.000Z';

  function storedRecord(id: string, listId: string, timestamp = '2026-01-01T10:00:00.000Z') {
    return { id, listId, nameId: 'n', nameValue: 'N', timestamp };
  }

  function storedList(id: string, extra: Record<string, unknown> = {}) {
    return { id, title: id, names: [], createdAt: LIST_DATE, updatedAt: LIST_DATE, ...extra };
  }

  function respondWith(data: unknown) {
    mocks.rpc.mockResolvedValue({ data: [{ ...ROOM, data }], error: null });
  }

  it('moves the records of an old-shape room into their lists', async () => {
    respondWith({
      lists: [storedList('list-a'), storedList('list-b')],
      history: [
        storedRecord('r1', 'list-a'),
        storedRecord('r2', 'list-b'),
        storedRecord('r3', 'list-a'),
      ],
    });

    const room = await getRoom('room-1');

    expect(room?.data).toEqual({
      lists: [
        storedList('list-a', {
          history: [storedRecord('r1', 'list-a'), storedRecord('r3', 'list-a')],
        }),
        storedList('list-b', { history: [storedRecord('r2', 'list-b')] }),
      ],
    });
  });

  it('keeps the history inside each list of a new-shape room', async () => {
    const listHistory = [storedRecord('r1', 'list-a')];
    respondWith({ lists: [storedList('list-a', { history: listHistory }), storedList('b')] });

    const room = await getRoom('room-1');

    expect(room?.data.lists.map((list) => list.history)).toEqual([listHistory, []]);
  });

  it('drops categoryId, sessionId and spinDuration from a payload saved by an older device', async () => {
    respondWith({
      lists: [
        storedList('list-a', {
          names: [
            {
              id: 'n',
              value: 'N',
              weight: 1,
              createdAt: LIST_DATE,
              lastSelectedAt: null,
              selectionCount: 0,
              isExcluded: false,
              categoryId: null,
            },
          ],
          history: [{ ...storedRecord('r1', 'list-a'), sessionId: '', spinDuration: 0 }],
        }),
      ],
    });

    const room = await getRoom('room-1');

    const [list] = room?.data.lists ?? [];
    expect(list.names[0]).not.toHaveProperty('categoryId');
    expect(list.history[0]).not.toHaveProperty('sessionId');
    expect(list.history[0]).not.toHaveProperty('spinDuration');
    expect(list.history[0]).toMatchObject({ id: 'r1', nameId: 'n', listId: 'list-a' });
  });

  it('normalizes every date field of a payload to ISO timestamps', async () => {
    respondWith({
      lists: [
        storedList('list-a', {
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T01:00:00+01:00',
          names: [
            {
              id: 'n',
              value: 'N',
              createdAt: '2026-01-01T00:00:00Z',
              lastSelectedAt: '2026-01-02T12:00:00.5Z',
            },
            { id: 'm', value: 'M', createdAt: '2026-01-01T00:00:00Z', lastSelectedAt: null },
          ],
          history: [storedRecord('r1', 'list-a', '2026-01-02T13:00:00+01:00')],
        }),
      ],
    });

    const room = await getRoom('room-1');

    const [list] = room?.data.lists ?? [];
    expect(list.createdAt).toBe(LIST_DATE);
    expect(list.updatedAt).toBe(LIST_DATE);
    expect(list.names.map((name) => [name.createdAt, name.lastSelectedAt])).toEqual([
      [LIST_DATE, '2026-01-02T12:00:00.500Z'],
      [LIST_DATE, null],
    ]);
    expect(list.history[0].timestamp).toBe('2026-01-02T12:00:00.000Z');
  });

  it('sorts each list history oldest first so picks from all devices read in time order', async () => {
    respondWith({
      lists: [
        storedList('list-a', {
          history: [
            storedRecord('device-b', 'list-a', '2026-01-02T10:00:00.000Z'),
            storedRecord('device-a', 'list-a', '2026-01-02T09:00:00.000Z'),
          ],
        }),
      ],
    });

    const room = await getRoom('room-1');

    expect(room?.data.lists[0].history.map((record) => record.id)).toEqual([
      'device-a',
      'device-b',
    ]);
  });

  it.each([
    [
      'a history timestamp is not a date',
      { lists: [storedList('a', { history: [storedRecord('r', 'a', 'soon')] })] },
    ],
    ['a list has no createdAt', { lists: [storedList('a', { createdAt: undefined })] }],
    ['lists is missing', {}],
    [
      'a timestamp has no time zone',
      { lists: [storedList('a', { history: [storedRecord('r', 'a', '2026-01-01T10:00:00')] })] },
    ],
  ])('rejects a payload where %s', async (_case, data) => {
    respondWith(data);

    await expect(getRoom('room-1')).rejects.toThrow(/Invalid timestamp|Malformed room payload/);
  });

  it('throws the rpc error', async () => {
    const rpcError = new Error('permission denied');
    mocks.rpc.mockResolvedValue({ data: null, error: rpcError });

    await expect(getRoom('room-1')).rejects.toBe(rpcError);
  });

  it('throws when Supabase is not configured', async () => {
    mocks.isSupabaseConfigured = false;

    await expect(getRoom('room-1')).rejects.toThrow('Supabase is not configured');
  });

  it('forwards saved broadcasts and subscription status, announces and closes', () => {
    const onSaved = vi.fn();
    const onSubscribed = vi.fn();

    const roomChannel = openRoomChannel('room-1', { onSaved, onSubscribed });
    const broadcastListener = mocks.channel.on.mock.calls[0][2];
    const statusListener = mocks.channel.subscribe.mock.calls[0][0];
    broadcastListener({ payload: { version: 5 } });
    statusListener('CHANNEL_ERROR');
    statusListener('SUBSCRIBED');
    roomChannel.announceSave(6);
    roomChannel.close();

    expect(mocks.channel.on).toHaveBeenCalledWith(
      'broadcast',
      { event: 'saved' },
      expect.any(Function)
    );
    expect(onSaved).toHaveBeenCalledWith(5);
    expect(onSubscribed).toHaveBeenCalledTimes(1);
    expect(mocks.channel.send).toHaveBeenCalledWith({
      type: 'broadcast',
      event: 'saved',
      payload: { version: 6 },
    });
    expect(mocks.removeChannel).toHaveBeenCalledWith(mocks.channel);
  });
});
