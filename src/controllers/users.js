import bcrypt from 'bcrypt';
import {createUser} from '../models/users.js';
import {authenticateUser} from '../models/users.js';
import { getAllUsers } from '../models/users.js';
import { addVolunteer } from '../models/users.js';
import { getAllProjects } from '../models/projects.js';
import { showVolunteersProjects } from '../models/users.js';
import { dropVolunteer } from '../models/users.js';

const showUserRegistrationForm = (req, res) => {
    res.render('register', { title: 'User Registration' });
}
const processUserRegistrationForm = async(req, res) =>{
const {name, email, password} = req.body;

try {
        // Hash the password before storing it
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Create the user in the database
        const userId = await createUser(name, email, passwordHash);

        // Redirect to the home page after successful registration
        req.flash('success', 'Registration successful! Please log in.');
        res.redirect('/');
    } catch (error) {
        console.error('Error registering user:', error);
        req.flash('error', 'An error occurred during registration. Please try again.');
        res.redirect('/register');
    }
};
const showLoginForm = (req, res)=>{
    res.render('login', { title: 'User Login' });
};
const processLoginForm = async (req, res) => {
    const { email, password } = req.body;
    
    try{
    const user =await authenticateUser(email, password);
        if(user){
            req.session.user = user;
            req.flash('success', 'Login successful!');

            if (res.locals.NODE_ENV === 'development') {
                console.log('User logged in:', user);
            }
            res.redirect('/');
            } else{
                req.flash('error','Invalid email or password.')
                res.redirect('/login');
            }
    }
    catch(error){
        console.error('Error during login:', error);
        req.flash('error', 'An error occurred during login. Please try again.');
        res.redirect('/dashboard');
    }
};
const processLogout = async(req,res)=>{
    if(req.session.user){
        delete req.session.user;
    }
    req.flash('success','Logout successful!');
    res.redirect('/login');
}
const requireLogin = (req, res, next) => {
    if (!req.session || !req.session.user) {
        req.flash('error', 'You must be logged in to access this page.');
        return res.redirect('/login');
    }
    next();
};
const showDashboard= async (req,res)=>{
    const user = req.session.user;

    user.volunteers = await showVolunteersProjects(user.user_id); // Fetch the user's volunteer projects
    res.render('dashboard', { 
        title: 'Dashboard',
        name: user.name,
        email: user.email
    });
};
const requireRole = (role)=>{
    return (req,res,next) =>{
        if (!req.session || !req.session.user){
            req.flash('error', 'You must be logged in to access this page');
            return res.redirect('/login');
        }
        if (req.session.user.role_name !== role){
            req.flash('error', 'You do not have permission to access this page');
            return res.redirect('/');
        }
        next();
    };
    
};
const showUsersPage = async(req,res)=>{
    const title= 'Registered users'
    const users = await getAllUsers();

    res.render('users', {title, users})

};
const processAddVolunteer= async (req, res)=>{
    const user = req.session.user;
    const userId = user.user_id;
    const projectId = req.params.id;

    try {
        const volunteer = await addVolunteer(userId, projectId);
        if (volunteer){
            
            req.flash('success', 'Volunteer added succesfully');
            if (res.locals.NODE_ENV === 'development') {
                console.log('Volunteer added:', volunteer);
            };

            res.redirect('/dashboard');
        } else {
            req.flash ('error', 'You have not been added to the project. Try again');
            res.redirect('/dashboard') 
        }}
        catch(error){
            if (error.code === '23505') {
                req.flash('error', 'You are already registered as a volunteer for this project.');
                 return res.redirect('/dashboard');
            };
        console.error('Error adding your name to the project:', error);
        req.flash('error', 'An error occurred during volunteer registration. Please try again.');
        res.redirect('/dashboard');
    }
    };

    const processShowVolunteersProjects = async (req, res) => {
        const user = req.session.user;
        const userId = user.user_id;
        const volunteers = await showVolunteersProjects(userId);
        user.volunteers = volunteers; // Store the volunteers in the user object
        res.redirect('/dashboard', { title: 'My Projects', volunteers });
    };
    const processDropVolunteer = async (req, res) => {
        const user = req.session.user;
        const userId = user.user_id;
        const projectId = req.params.id;


        try {
            const volunteer = await dropVolunteer(userId, projectId);
            if (volunteer) {
                req.flash('success', 'Volunteer removed successfully');
            } else {
                req.flash('error', 'Failed to remove volunteer');
            }
            res.redirect('/dashboard');
        } catch (error) {
            console.error('Error removing volunteer:', error);
            req.flash('error', 'An error occurred while removing the volunteer. Please try again.');
            res.redirect('/dashboard');
        }
    };

export {showUserRegistrationForm, processUserRegistrationForm, showLoginForm, processLoginForm, processLogout, requireLogin, showDashboard, requireRole, showUsersPage, processAddVolunteer, processShowVolunteersProjects, processDropVolunteer};

