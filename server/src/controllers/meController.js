export async function me(req, res) {
  const u = req.user;
  return res.json({
    user: {
      id: u._id,
      email: u.email,
      name: u.name,
    },
  });
}
