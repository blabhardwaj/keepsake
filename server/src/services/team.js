import { User } from '../models/User.js';
import { Workspace } from '../models/Workspace.js';
import { AppError, missing } from '../utils/AppError.js';
import { hashPassword, randomCode, sha256 } from '../utils/password.js';

const fields = 'email name role mustChange createdAt';

export const getTeam = async ({ _id, role, workspace }) => {
  const members = await User.find({ workspace: workspace._id })
    .select(fields)
    .sort({ createdAt: 1 })
    .lean();
  const owner = role === 'owner';
  return {
    workspace: {
      _id: workspace._id,
      name: workspace.name,
      ...(owner && {
        inviteCode: workspace.inviteCode,
        hasHookToken: Boolean(workspace.hookHash),
        hasSentrySecret: Boolean(workspace.sentrySecret),
      }),
    },
    members: members.map((member) => ({
      ...member,
      isYou: member._id.equals(_id),
    })),
  };
};

const findMember = async (owner, id) => {
  if (owner._id.equals(id)) {
    throw new AppError(409, 'STATE_CONFLICT', 'You cannot do this to yourself');
  }
  const member = await User.findOne({
    _id: id,
    workspace: owner.workspace._id,
  });
  if (!member) throw missing('Member');
  return member;
};

export const resetMember = async (owner, id) => {
  const member = await findMember(owner, id);
  const password = randomCode(12);
  member.passHash = await hashPassword(password);
  member.mustChange = true;
  member.version += 1;
  await member.save();
  return { password };
};

export const removeMember = async (owner, id) => {
  const member = await findMember(owner, id);
  await member.deleteOne();
};

const updateSpace = (owner, update) =>
  Workspace.updateOne({ _id: owner.workspace._id }, update);

export const newInvite = async (owner) => {
  const inviteCode = randomCode();
  await updateSpace(owner, { inviteCode });
  return { inviteCode };
};

export const newHookToken = async (owner) => {
  const token = `kh_${randomCode(24)}`;
  await updateSpace(owner, { hookHash: sha256(token) });
  return { token };
};

export const setSentry = async (owner, { secret }) => {
  await updateSpace(
    owner,
    secret ? { sentrySecret: secret } : { $unset: { sentrySecret: 1 } },
  );
  return { hasSentrySecret: Boolean(secret) };
};

export const findHookSpace = (token) =>
  Workspace.findOne({ hookHash: sha256(token) }).lean();

export const findSpace = (id) => Workspace.findById(id).lean();

export const firstSpace = () =>
  Workspace.findOne().sort({ createdAt: 1 }).lean();
