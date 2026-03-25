import { User } from '../models/User.js';
import { verifyGoogleIdToken } from '../services/authFirebase.js';
import { signUserToken } from '../utils/jwt.js';

export async function googleAuth(req, res) {
  try {
    const { idToken } = req.body || {};
    if (!idToken) {
      return res.status(400).json({ error: 'idToken required' });
    }
    const { googleId, email, name } = await verifyGoogleIdToken(idToken);

    let user = await User.findOne({ googleId });
    if (!user) {
      user = await User.create({ googleId, email, name });
    } else {
      user.email = email || user.email;
      user.name = name || user.name;
      await user.save();
    }

    const token = signUserToken(user._id.toString());
    return res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (e) {
    console.error(e);
    return res.status(401).json({ error: 'Google auth failed', detail: e.message });
  }
}
