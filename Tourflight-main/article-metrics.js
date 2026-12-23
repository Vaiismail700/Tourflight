const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');

const pending = new Map();
const key = value => createHash('sha256').update(value).digest('hex');

module.exports = function articleMetrics(directory, article, action) {
  const file = path.join(directory, key(article) + '.json');
  const job = (pending.get(file) || Promise.resolve()).catch(() => {}).then(async () => {
    let state = { shares: 0, likes: 0, dislikes: 0, votes: {} };
    try {
      state = JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (action) {
      if (action.kind === 'share') state.shares++;
      else {
        const voter = key(action.voter);
        const previous = state.votes[voter];
        if (previous) state[previous === 'like' ? 'likes' : 'dislikes']--;
        if (action.vote) {
          state.votes[voter] = action.vote;
          state[action.vote === 'like' ? 'likes' : 'dislikes']++;
        } else delete state.votes[voter];
      }
      await fs.mkdir(directory, { recursive: true, mode: 0o700 });
      const temporary = file + '.' + process.pid + '.tmp';
      await fs.writeFile(temporary, JSON.stringify(state), { mode: 0o600 });
      await fs.rename(temporary, file);
    }
    return { shares: state.shares, likes: state.likes, dislikes: state.dislikes };
  });
  pending.set(file, job);
  const cleanup = () => { if (pending.get(file) === job) pending.delete(file); };
  job.then(cleanup, cleanup);
  return job;
};
