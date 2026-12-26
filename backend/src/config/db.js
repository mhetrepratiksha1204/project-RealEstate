const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

module.exports = async function connectDb(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection;
};
