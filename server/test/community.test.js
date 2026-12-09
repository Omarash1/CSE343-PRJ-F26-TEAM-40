const test = require('node:test');
const assert = require('node:assert/strict');
const Community = require('../src/models/Community');
const {
  createCommunity,
  joinCommunity,
  leaveCommunity,
  updateCommunity,
  deleteCommunity,
} = require('../src/controllers/communityController');
const { requireCommunityModerator } = require('../src/middleware/communityModeration');

function response() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.body = value; return this; },
  };
}

function document(value) {
  return { ...value, toObject: () => value };
}

test('creates a normalized community with the creator as member and moderator', async () => {
  Community.findOne = async () => null;
  Community.create = async (value) => value;
  const res = response();

  await createCommunity({
    body: { name: '  Gaming  ', description: 'Games', isPrivate: false },
    user: { id: 'user-1' },
  }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.name, 'gaming');
  assert.deepEqual(res.body.members, ['user-1']);
  assert.deepEqual(res.body.moderators, ['user-1']);
});

test('joining and leaving update membership atomically', async () => {
  Community.findOneAndUpdate = async (filter, update) => document({
    name: filter.name,
    members: update.$addToSet ? ['user-2'] : [],
    memberCount: update.$inc.memberCount,
  });
  const joinResponse = response();
  await joinCommunity({ params: { name: 'gaming' }, user: { id: 'user-2' } }, joinResponse);
  assert.equal(joinResponse.statusCode, 200);
  assert.equal(joinResponse.body.isMember, true);

  Community.findOneAndUpdate = async () => document({ name: 'gaming', members: [], memberCount: 1 });
  const leaveResponse = response();
  await leaveCommunity({ params: { name: 'gaming' }, user: { id: 'user-2' } }, leaveResponse);
  assert.equal(leaveResponse.statusCode, 200);
  assert.equal(leaveResponse.body.isMember, false);
});

test('updates and deletes a community', async () => {
  Community.findOneAndUpdate = async () => document({ name: 'new-name', description: 'Updated' });
  const updateResponse = response();
  await updateCommunity({ params: { name: 'old-name' }, body: { name: 'New-Name', description: 'Updated' } }, updateResponse);
  assert.equal(updateResponse.statusCode, 200);
  assert.equal(updateResponse.body.name, 'new-name');

  Community.findOneAndDelete = async () => document({ name: 'new-name' });
  const deleteResponse = response();
  await deleteCommunity({ params: { name: 'new-name' } }, deleteResponse);
  assert.equal(deleteResponse.statusCode, 204);
});

test('rejects a non-moderator', async () => {
  Community.findOne = async () => document({
    creator: 'creator-1',
    moderators: ['moderator-1'],
  });
  const res = response();
  let nextCalled = false;

  await requireCommunityModerator(
    { params: { name: 'gaming' }, user: { id: 'member-1' } },
    res,
    () => { nextCalled = true; }
  );

  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
