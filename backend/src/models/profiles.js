const { Schema, model } = require('mongoose');
const toJson = require('./plugins');

const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true };

const buyer = new Schema(
  {
    user: userRef,
    preferredCity: { type: String, default: '', trim: true },
    budgetMax: { type: Number, min: 0 },
    wishlist: [{ type: Schema.Types.ObjectId, ref: 'Property' }],
  },
  { timestamps: true }
);
const seller = new Schema(
  { user: userRef, companyName: { type: String, default: '', trim: true }, address: { type: String, default: '', trim: true } },
  { timestamps: true }
);
const agent = new Schema(
  {
    user: userRef,
    licenseNo: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    commissionRate: { type: Number, min: 0, max: 100, default: 2 },
  },
  { timestamps: true }
);
[buyer, seller, agent].forEach((s) => s.plugin(toJson));

const BuyerProfile = model('BuyerProfile', buyer);
const SellerProfile = model('SellerProfile', seller);
const AgentProfile = model('AgentProfile', agent);

module.exports = {
  BuyerProfile,
  SellerProfile,
  AgentProfile,
  byRole: { BUYER: BuyerProfile, SELLER: SellerProfile, AGENT: AgentProfile },
  fieldsByRole: {
    BUYER: ['preferredCity', 'budgetMax'],
    SELLER: ['companyName', 'address'],
    AGENT: ['licenseNo', 'city', 'experienceYears', 'commissionRate'],
  },
};
