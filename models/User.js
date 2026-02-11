import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    googleId: {
        type: String,
        required: true,
        unique: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    name: {
        type: String,
        required: true,
    },
    picture: {
        type: String,
    },
    // OAuth tokens (encrypted in production)
    accessToken: {
        type: String,
        required: true,
    },
    refreshToken: {
        type: String,
        required: true,
    },
    tokenExpiry: {
        type: Date,
    },
}, {
    timestamps: true, // Adds createdAt and updatedAt
});

// Method to check if access token is expired
userSchema.methods.isTokenExpired = function () {
    return this.tokenExpiry && new Date() >= this.tokenExpiry;
};

const User = mongoose.model('User', userSchema);

export default User;
