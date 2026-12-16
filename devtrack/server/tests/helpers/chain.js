// Fake Mongoose query: supports .sort() .populate() .select() .lean() chaining
// and can be awaited, like a real Query.
module.exports = function chain(result) {
  const query = {
    sort: jest.fn(() => query),
    populate: jest.fn(() => query),
    select: jest.fn(() => query),
    lean: jest.fn(() => query),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
};
