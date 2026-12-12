import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { User } from '../models/User.js';
import { Workspace } from '../models/Workspace.js';
import { AppError } from '../utils/AppError.js';
import { checkPassword, hashPassword, randomCode } from '../utils/password.js';
import { makeToken, readToken } from '../utils/token.js';

const WRONG = "That email and password don't match";

export const toUser = ({ _id, email, name, role, mustChange, workspace }) => ({
  _id,
  email,
  name,
  role,
  mustChange,
  workspace: { _id: workspace._id, name: workspace.name },
});

const session = async (user) => {
  const found = await User.findById(user._id).populate('workspace').lean();
  return { token: makeToken(found), user: toUser(found) };
};

const claimOrphans = async (workspace) => {
  const filter = { workspace: null };
  await Incident.updateMany(filter, { workspace });
  await Occurrence.updateMany(filter, { workspace });
};

const pickWorkspace = async ({ invite, team, name }) => {
  if (invite) {
    const found = await Workspace.findOne({ inviteCode: invite }).lean();
    if (!found)
      throw new AppError(400, 'BAD_INVITE', 'That invite code is not valid');
    return { workspace: found._id, role: 'member' };
  }
  const created = await Workspace.create({
    name: team ?? `${name}'s team`,
    inviteCode: randomCode(),
  });
  await claimOrphans(created._id);
  return { workspace: created._id, role: 'owner' };
};

export const signUp = async ({ password, ...form }) => {
  if (await User.exists({ email: form.email })) {
    throw new AppError(409, 'EMAIL_TAKEN', 'That email already has an account');
  }
  const passHash = await hashPassword(password);
  const place = await pickWorkspace(form);
  const user = await User.create({ ...form, ...place, passHash });
  return session(user);
};

export const logIn = async ({ email, password }) => {
  const user = await User.findOne({ email }).lean();
  if (!(await checkPassword(password, user?.passHash))) {
    throw new AppError(401, 'WRONG_LOGIN', WRONG);
  }
  return session(user);
};

export const whoIs = async (token) => {
  const data = readToken(token);
  if (!data) return null;
  const user = await User.findById(data.u).populate('workspace').lean();
  if (!user?.workspace || user.version !== data.v) return null;
  return user;
};

export const changePassword = async (user, { current, next }) => {
  if (!(await checkPassword(current, user.passHash))) {
    throw new AppError(
      400,
      'WRONG_PASSWORD',
      'Your current password is not right',
    );
  }
  await User.updateOne(
    { _id: user._id },
    {
      passHash: await hashPassword(next),
      mustChange: false,
      $inc: { version: 1 },
    },
  );
  return session(user);
};
