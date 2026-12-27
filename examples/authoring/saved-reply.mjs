// Stands in for an AI provider, so you can run the example without a key. It always proposes the same rule.
export const savedReply = {
  async complete({ input }) {
    const { base, snapshot, entries: [{ model, domain }] } = JSON.parse(input).currentContext;
    const message = 'Choose a room that allows guests.';
    const example = (id, allowsGuests, guests, saved) => ({ id, initial: { allowsGuests, seats: '8' },
      actions: [{ id: 'Book', operation: 'bookings.save', args: { guests }, facts: { saved, message: saved ? '' : message } }] });
    return { text: '', usage: { inputTokens: 0, outputTokens: 0 }, calls: [{ id: 'proposal', name: 'prepare_candidate', arguments: { candidate: {
      base, snapshot,
      agreement: { outcomes: ['Refuse a booking with guests in a room that does not allow guests.'], exclusions: [] },
      programs: [{ model: model.digest, entrypoint: 'BeforeBooking', domain, name: 'guests-need-a-guest-room',
        steps: [
          { id: 'room', call: 'rooms.get', args: [{ name: 'roomId', value: { cel: 'input.roomId' } }], when: null, onError: [] },
          { id: 'refused', let: { cel: 'input.guests > 0 && !room.allowsGuests' } },
        ],
        return: [
          { name: 'decision', value: { cel: "refused ? 'DENY' : 'ALLOW'" } },
          { name: 'message', value: { cel: `refused ? '${message}' : ''` } },
        ] }],
      cases: [example('GuestsNotAllowed', false, '2', false), example('NoGuests', false, '0', true), example('GuestsAllowed', true, '2', true)],
    } } }] };
  },
};
