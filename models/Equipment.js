const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Owner is required.'],
        index: true
    },
    category: {
        type: String,
        required: [true, 'Category is required.'],
        trim: true,
        maxlength: [200, 'Category cannot exceed 200 characters.']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [2000, 'Description cannot exceed 2000 characters.'],
        default: ''
    },
    dailyPrice: {
        type: Number,
        required: [true, 'Daily price is required.'],
        min: [0, 'Price cannot be negative.']
    },
    districtLocation: {
        type: String,
        required: [true, 'District location is required.'],
        trim: true
    },
    imageUrl: {
        type: String,
        default: 'https://placehold.co/800x400?text=No+Image'
    },
    imagePublicId: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ['Available', 'Rented', 'Unavailable'],
        default: 'Available'
    }
}, {
    timestamps: true
});

// Index for browsing available equipment
equipmentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Equipment', equipmentSchema);
