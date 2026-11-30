import db from './db.js';
import bcrypt from 'bcrypt';

const createUser =async (name, email, passwordHash) =>{
    const default_role = 'user';
    const query=`
    INSERT INTO users (name, email, password_hash, role_id)
    VALUES ($1, $2, $3, (SELECT role_id FROM roles WHERE role_name=$4))
    RETURNING user_id`;
    const queryParams =[name, email, passwordHash, default_role];
    const result = await db.query(query, queryParams);
    if (result.rows.length ===0) {
        throw new Error ('Failed to create user');
    };
    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new user with ID:', result.rows[0].user_id);
    }
    return result.rows[0].user_id;
};
const findUserByEmail = async(email) =>{
    const query =`
    SELECT u.user_id, u.name, u.email, u.password_hash, r.role_name
    FROM users u
    JOIN roles r
    ON u.role_id=r.role_id
    WHERE email = $1`;
    const queryParams = [email];
    const result = await db.query(query, queryParams);
    if (result.rows.length===0) {
        return null;
    }
    return result.rows[0];
};
const verifyPassword = async (password, passwordHash) => {
    return await bcrypt.compare(password, passwordHash);
};
const authenticateUser = async (email, password) => {
    const user = await findUserByEmail(email);
    if (!user) {
        return null;
    };
    const isPasswordValid = await verifyPassword(password, user.password_hash);
    if (!isPasswordValid) {
        return null;
    };
    return {
        user_id: user.user_id, 
        name: user.name, 
        email: user.email, 
        role_id:user.role_id,
        role_name:user.role_name
}};
const getAllUsers = async()=>{
    const query =`
        SELECT u.name, u.email, r.role_name
        FROM users u
        JOIN roles r
        ON u.role_id=r.role_id`
        const result= await db.query(query);
        if(!result.rows.length===0){
            return null
        }
        return result.rows
};
const addVolunteer = async (userId, projectId) =>{
    const query =  `UPDATE volunteers_projects (user_id, project_id)
        VALUES $1, $2;`
        const queryParams = [userId, projectId]
        const result = await db.query(query, queryParams);
        return result.rows;

};
const showVolunteersProjects= async (userId)=>{
    const query = ` SELECT p.project_name FROM
        volunteers_projects vp 
        JOIN volunteers v
        ON vp.user_id = v.user_id
        JOIN projects p
        ON v.project_id = p.project_id; `

        const result = await db.query (query, userId);
        return result.rows;
   
};


export {createUser, findUserByEmail, authenticateUser, getAllUsers, addVolunteer, showVolunteersProjects};

