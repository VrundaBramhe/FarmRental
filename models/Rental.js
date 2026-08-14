const mongoose = require('mongoose');

const rentalSchema = new mongoose.Schema({
    equipment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Equipment',
        required: [true, 'Equipment reference is required.']
    },
    renter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Renter reference is required.']
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Owner reference is required.']
    },
    startDate: {
        type: Date,
        required: [true, 'Start date is required.']
    },
    endDate: {
        type: Date,
        required: [true, 'End date is required.']
    },
    totalCost: {
        type: Number,
        required: [true, 'Total cost is required.'],
        min: [0, 'Total cost cannot be negative.']
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending'
    }
}, {
    timestamps: true
});

// Indexes for common queries
rentalSchema.index({ renter: 1, createdAt: -1 });
rentalSchema.index({ owner: 1, createdAt: -1 });
rentalSchema.index({ equipment: 1, status: 1 });

module.exports = mongoose.model('Rental', rentalSchema);
