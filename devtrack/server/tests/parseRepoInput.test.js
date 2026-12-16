const parseRepoInput = require('../utils/parseRepoInput');

describe('parseRepoInput', () => {
  test.each([
    ['facebook/react', 'facebook', 'react'],
    ['  facebook/react  ', 'facebook', 'react'],
    ['https://github.com/facebook/react', 'facebook', 'react'],
    ['http://www.github.com/facebook/react/', 'facebook', 'react'],
    ['github.com/facebook/react.git', 'facebook', 'react'],
    ['https://github.com/facebook/react/pull/123?x=1#top', 'facebook', 'react'],
    ['vercel/next.js', 'vercel', 'next.js'],
  ])('parses %s', (input, owner, name) => {
    expect(parseRepoInput(input)).toEqual({ owner, name });
  });

  test.each([
    [''], ['   '], ['react'], ['a/b/c'], ['-bad/repo'], ['owner/na me'],
    ['https://github.com/onlyowner'], ['owner/..'], [null], [42], ['https://gitlab.com/a/b'],
  ])('rejects %p with a 400', (input) => {
    expect.assertions(2);
    try {
      parseRepoInput(input);
    } catch (err) {
      expect(err.statusCode).toBe(400);
      expect(err.message).toMatch(/owner\/name/);
    }
  });
});
