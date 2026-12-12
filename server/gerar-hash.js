import bcrypt from "bcryptjs";
const senha = process.argv[2];
console.log(await bcrypt.hash(senha, 10));
