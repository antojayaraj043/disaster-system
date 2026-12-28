const crypto = require('crypto');
const BlockchainRecord = require('../models/BlockchainRecord');

const calculateHash = (index, timestamp, data, previousHash) => {
  return crypto
    .createHash('sha256')
    .update(index + timestamp + data + previousHash)
    .digest('hex');
};

const createBlock = (reportId, data, previousHash, index) => {
  const timestamp = new Date().toISOString();
  const hash = calculateHash(index, timestamp, data, previousHash);

  return {
    reportId,
    index,
    timestamp: new Date(timestamp),
    data,
    previousHash,
    hash,
  };
};

const getLatestBlock = async () => {
  return BlockchainRecord.findOne().sort({ index: -1 });
};

const addBlock = async (reportId, data) => {
  const latestBlock = await getLatestBlock();

  let index = 0;
  let previousHash = '0';

  if (latestBlock) {
    index = latestBlock.index + 1;
    previousHash = latestBlock.hash;
  }

  const block = createBlock(reportId, data, previousHash, index);
  const savedBlock = await BlockchainRecord.create(block);
  return savedBlock;
};

const verifyChain = async () => {
  const blocks = await BlockchainRecord.find().sort({ index: 1 });

  if (blocks.length === 0) {
    return { valid: true, message: 'Chain is empty' };
  }

  for (let i = 1; i < blocks.length; i++) {
    const currentBlock = blocks[i];
    const previousBlock = blocks[i - 1];

    const recalculatedHash = calculateHash(
      currentBlock.index,
      currentBlock.timestamp.toISOString(),
      currentBlock.data,
      currentBlock.previousHash
    );

    if (currentBlock.hash !== recalculatedHash) {
      return { valid: false, message: `Block ${currentBlock.index} hash is invalid` };
    }

    if (currentBlock.previousHash !== previousBlock.hash) {
      return { valid: false, message: `Block ${currentBlock.index} previous hash mismatch` };
    }
  }

  return { valid: true, message: 'Chain is valid' };
};

const verifyReport = async (reportId) => {
  const block = await BlockchainRecord.findOne({ reportId });

  if (!block) {
    return { valid: false, message: 'No blockchain record found for this report' };
  }

  const recalculatedHash = calculateHash(
    block.index,
    block.timestamp.toISOString(),
    block.data,
    block.previousHash
  );

  if (block.hash !== recalculatedHash) {
    return { valid: false, message: 'Report blockchain record has been tampered with' };
  }

  return { valid: true, message: 'Report blockchain record is valid', block };
};

module.exports = {
  calculateHash,
  createBlock,
  getLatestBlock,
  addBlock,
  verifyChain,
  verifyReport,
};
