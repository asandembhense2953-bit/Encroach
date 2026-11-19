// What the API is allowed to send about a user (never the password hash)
const userView = (u) => ({
  id: u.id,
  name: u.name,
  surname: u.surname,
  email: u.email,
  cellphone: u.cellphone,
  address: u.address || '',
  province: u.province || '',
  role: u.role,
  mustChangePassword: !!u.must_change_password,
});
module.exports = { userView };
