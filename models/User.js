const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: [true, 'Full name is required.'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters.']
    },
    phoneNumber: {
        type: String,
        required: [true, 'Phone number is required.'],
        unique: true,
        trim: true,
        match: [/^\d{10,15}$/, 'Please enter a valid phone number.']
    },
    passwordHash: {
        type: String,
        required: [true, 'Password is required.']
    }
}, {
    timestamps: true
});

// Index for fast phone number lookups during login
userSchema.index({ phoneNumber: 1 });

module.exports = mongoose.model('User', userSchema);
