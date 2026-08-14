
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const multer = require("multer");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { v2: cloudinary } = require("cloudinary");

require("dotenv").config();

// ==========================================
// DATABASE & MODELS
// ==========================================

const connectDB = require("./config/db.js");
const User = require("./models/User.js");
const Equipment = require("./models/Equipment.js");
const Rental = require("./models/Rental.js");

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const authenticateToken = require("./middleware/auth.js");

// ==========================================
// CLOUDINARY CONFIGURATION
// ==========================================

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ==========================================
// MULTER CONFIGURATION
// ==========================================

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(
                new Error(
                    "Invalid file type. Only JPG, PNG, and WebP are allowed."
                ),
                false
            );
        }
    },
});

// ==========================================
// CLOUDINARY UPLOAD HELPER
// ==========================================

function uploadImageToCloudinary(file) {
    return new Promise((resolve, reject) => {
        if (!file || !file.buffer) {
            return reject(new Error("No image file received."));
        }

        console.log("Starting Cloudinary upload...");
        console.log("File type:", file.mimetype);
        console.log("File size:", file.size);

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "farm_rentals",
                resource_type: "image",
            },
            (error, result) => {
                if (error) {
                    console.error(
                        "Cloudinary upload error:",
                        error
                    );
                    return reject(error);
                }

                console.log(
                    "Cloudinary upload successful!"
                );
                console.log(
                    "Public ID:",
                    result.public_id
                );
                console.log(
                    "URL:",
                    result.secure_url
                );

                resolve(result);
            }
        );

        uploadStream.end(file.buffer);
    });
}

// ==========================================
// DELETE CLOUDINARY IMAGE HELPER
// ==========================================

async function deleteCloudinaryImage(publicId) {
    if (!publicId) return;

    try {
        await cloudinary.uploader.destroy(publicId, {
            resource_type: "image",
        });

        console.log(
            "Cloudinary image deleted:",
            publicId
        );
    } catch (error) {
        console.warn(
            "Failed to delete Cloudinary image:",
            error.message
        );
    }
}

// ==========================================
// INITIALIZE EXPRESS
// ==========================================

const app = express();

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(
    helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
    })
);

app.use(cors());

app.use(
    express.json({
        limit: "1mb",
    })
);

app.use(express.static("public"));

// ==========================================
// RATE LIMITING
// ==========================================

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,

    message: {
        success: false,
        message:
            "Too many attempts. Please try again later.",
    },

    standardHeaders: true,
    legacyHeaders: false,
});

// ==========================================
// HELPER: GENERATE JWT
// ==========================================

function generateToken(user) {
    if (!process.env.JWT_SECRET) {
        throw new Error(
            "JWT_SECRET is not configured."
        );
    }

    return jwt.sign(
        {
            id: user._id.toString(),
            name: user.fullName,
            phone: user.phoneNumber,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "24h",
        }
    );
}

// ==========================================
// HELPER: FORMAT USER
// ==========================================

function formatUser(user) {
    return {
        id: user._id.toString(),
        name: user.fullName,
        phone: user.phoneNumber,
    };
}

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

function isValidObjectId(id) {
    return /^[0-9a-fA-F]{24}$/.test(id);
}

// ==========================================
// 1. REGISTER
// ==========================================

app.post(
    "/api/register",
    authLimiter,
    async (req, res) => {
        try {
            const {
                fullName,
                phone,
                password,
            } = req.body;

            if (
                !fullName ||
                !phone ||
                !password
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "All fields are required.",
                });
            }

            if (fullName.length > 100) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Name is too long.",
                });
            }

            if (!/^\d{10,15}$/.test(phone)) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Please enter a valid phone number (10-15 digits).",
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Password must be at least 6 characters.",
                });
            }

            const existingUser =
                await User.findOne({
                    phoneNumber: phone,
                });

            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Phone number already registered.",
                });
            }

            const salt =
                await bcrypt.genSalt(10);

            const hashedPassword =
                await bcrypt.hash(
                    password,
                    salt
                );

            const newUser =
                await User.create({
                    fullName: fullName.trim(),
                    phoneNumber: phone.trim(),
                    passwordHash:
                        hashedPassword,
                });

            const token =
                generateToken(newUser);

            res.status(201).json({
                success: true,
                message:
                    "Account created successfully!",
                token,
                user: formatUser(newUser),
            });
        } catch (error) {
            console.error(
                "Registration Error:",
                error
            );

            if (error.code === 11000) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Phone number already registered.",
                });
            }

            res.status(500).json({
                success: false,
                message:
                    "Server error during registration.",
            });
        }
    }
);

// ==========================================
// 2. LOGIN
// ==========================================

app.post(
    "/api/login",
    authLimiter,
    async (req, res) => {
        try {
            const {
                phone,
                password,
            } = req.body;

            if (!phone || !password) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Phone and password are required.",
                });
            }

            const user =
                await User.findOne({
                    phoneNumber: phone,
                });

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message:
                        "Invalid phone number or password.",
                });
            }

            const isMatch =
                await bcrypt.compare(
                    password,
                    user.passwordHash
                );

            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message:
                        "Invalid phone number or password.",
                });
            }

            const token =
                generateToken(user);

            res.status(200).json({
                success: true,
                token,
                user: formatUser(user),
            });
        } catch (error) {
            console.error(
                "Login Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Server error during login.",
            });
        }
    }
);

// ==========================================
// 3. LOGOUT
// ==========================================

app.post(
    "/api/auth/logout",
    (req, res) => {
        res.status(200).json({
            success: true,
            message:
                "Logged out successfully.",
        });
    }
);

// ==========================================
// 4. CURRENT USER
// ==========================================

app.get(
    "/api/auth/me",
    authenticateToken,
    async (req, res) => {
        try {
            const user =
                await User.findById(
                    req.user.id
                ).select("-passwordHash");

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message:
                        "User not found.",
                });
            }

            
            res.status(200).json({
                success: true,
                user: formatUser(user),
            });
        } catch (error) {
            console.error(
                "Auth/Me Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Server error.",
            });
        }
    }
);

// ==========================================
// 5. GET ALL AVAILABLE EQUIPMENT
// ==========================================

app.get(
    "/api/equipment",
    async (req, res) => {
        try {
            const equipment =
                await Equipment.find({
                    status: "Available",
                })
                    .populate(
                        "owner",
                        "fullName"
                    )
                    .sort({
                        createdAt: -1,
                    })
                    .lean();

            const data =
                equipment.map((item) => ({
                    _id: item._id,
                    category:
                        item.category,
                    dailyPrice:
                        item.dailyPrice,
                    districtLocation:
                        item.districtLocation,
                    status:
                        item.status,
                    imageUrl:
                        item.imageUrl,
                    ownerName:
                        item.owner
                            ? item.owner
                                  .fullName
                            : "Unknown",
                }));

            res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            console.error(
                "Fetch Equipment Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Failed to load equipment.",
            });
        }
    }
);

// ==========================================
// 6. GET MY EQUIPMENT
// ==========================================

app.get(
    "/api/equipment/my",
    authenticateToken,
    async (req, res) => {
        try {
            const equipment =
                await Equipment.find({
                    owner: req.user.id,
                })
                    .sort({
                        createdAt: -1,
                    })
                    .lean();

            const data =
                equipment.map((item) => ({
                    _id: item._id,
                    category:
                        item.category,
                    description:
                        item.description,
                    dailyPrice:
                        item.dailyPrice,
                    districtLocation:
                        item.districtLocation,
                    imageUrl:
                        item.imageUrl,
                    status:
                        item.status,
                }));

            res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            console.error(
                "Fetch Inventory Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Failed to load inventory.",
            });
        }
    }
);

// ==========================================
// 7. GET SINGLE EQUIPMENT
// ==========================================

app.get(
    "/api/equipment/:id",
    async (req, res) => {
        try {
            const { id } =
                req.params;

            if (!isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid equipment ID.",
                });
            }

            const item =
                await Equipment.findById(
                    id
                )
                    .populate(
                        "owner",
                        "fullName"
                    )
                    .lean();

            if (!item) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Equipment not found.",
                });
            }

            const data = {
                _id: item._id,

                owner: item.owner
                    ? item.owner._id
                    : null,

                category:
                    item.category,

                description:
                    item.description,

                dailyPrice:
                    item.dailyPrice,

                districtLocation:
                    item.districtLocation,

                imageUrl:
                    item.imageUrl,

                status:
                    item.status,

                ownerName:
                    item.owner
                        ? item.owner.fullName
                        : "Unknown",
            };

            res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            console.error(
                "Single Equipment Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Server error.",
            });
        }
    }
);

// ==========================================
// 8. ADD EQUIPMENT
// ==========================================

app.post(
    "/api/equipment",
    authenticateToken,
    upload.single("image"),
    async (req, res) => {
        let uploadedImage = null;

        try {
            const {
                category,
                description,
                dailyPrice,
                district,
            } = req.body;

            const ownerId =
                req.user.id;

            if (
                !category ||
                !dailyPrice ||
                !district
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Category, price, and district are required.",
                });
            }

            if (
                isNaN(dailyPrice) ||
                Number(dailyPrice) <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Daily price must be a positive number.",
                });
            }

            let imageUrl =
                "https://placehold.co/800x400?text=No+Image";

            let imagePublicId = null;

            // Upload image only if provided
            if (req.file) {
                uploadedImage =
                    await uploadImageToCloudinary(
                        req.file
                    );

                imageUrl =
                    uploadedImage.secure_url;

                imagePublicId =
                    uploadedImage.public_id;
            }

            await Equipment.create({
                owner: ownerId,

                category:
                    category.trim(),

                description:
                    description
                        ? description.trim()
                        : "",

                dailyPrice:
                    Number(dailyPrice),

                districtLocation:
                    district.trim(),

                imageUrl,

                imagePublicId,

                status: "Available",
            });

            res.status(201).json({
                success: true,
                message:
                    "Listed successfully!",
                imageUrl,
            });
        } catch (error) {
            console.error(
                "Add Equipment Error:",
                error
            );

            // Cleanup Cloudinary image
            // if MongoDB save failed.
            if (
                uploadedImage?.public_id
            ) {
                await deleteCloudinaryImage(
                    uploadedImage.public_id
                );
            }

            res.status(500).json({
                success: false,
                message:
                    error.message ||
                    "Failed to add equipment.",
            });
        }
    }
);

// ==========================================
// 9. UPDATE EQUIPMENT
// ==========================================

app.put(
    "/api/equipment/:id",
    authenticateToken,
    upload.single("image"),
    async (req, res) => {
        try {
            const { id } =
                req.params;

            if (!isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid equipment ID.",
                });
            }

            const equipment =
                await Equipment.findById(
                    id
                );

            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Equipment not found.",
                });
            }

            if (
                equipment.owner.toString() !==
                req.user.id
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Unauthorized: You can only edit your own equipment.",
                });
            }

            const {
                category,
                description,
                dailyPrice,
                district,
            } = req.body;

            if (category) {
                equipment.category =
                    category.trim();
            }

            if (
                description !==
                undefined
            ) {
                equipment.description =
                    description.trim();
            }

            if (dailyPrice) {
                if (
                    isNaN(dailyPrice) ||
                    Number(dailyPrice) <= 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message:
                            "Daily price must be a positive number.",
                    });
                }

                equipment.dailyPrice =
                    Number(dailyPrice);
            }

            if (district) {
                equipment.districtLocation =
                    district.trim();
            }

            // Replace image
            if (req.file) {
                const oldPublicId =
                    equipment.imagePublicId;

                const uploadedImage =
                    await uploadImageToCloudinary(
                        req.file
                    );

                equipment.imageUrl =
                    uploadedImage.secure_url;

                equipment.imagePublicId =
                    uploadedImage.public_id;

                // Delete old image only after
                // new image uploaded successfully.
                if (oldPublicId) {
                    await deleteCloudinaryImage(
                        oldPublicId
                    );
                }
            }

            await equipment.save();

            res.status(200).json({
                success: true,
                message:
                    "Equipment updated successfully!",
            });
        } catch (error) {
            console.error(
                "Update Equipment Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    error.message ||
                    "Failed to update equipment.",
            });
        }
    }
);

// ==========================================
// 10. DELETE EQUIPMENT
// ==========================================

app.delete(
    "/api/equipment/:id",
    authenticateToken,
    async (req, res) => {
        try {
            const { id } =
                req.params;

            if (!isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid equipment ID.",
                });
            }

            const equipment =
                await Equipment.findById(
                    id
                );

            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Equipment not found.",
                });
            }

            if (
                equipment.owner.toString() !==
                req.user.id
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Unauthorized.",
                });
            }

            const activeRentals =
                await Rental.countDocuments({
                    equipment: id,
                    status: {
                        $in: [
                            "Pending",
                            "Approved",
                        ],
                    },
                });

            if (activeRentals > 0) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Cannot delete: active bookings exist.",
                });
            }

            if (
                equipment.imagePublicId
            ) {
                await deleteCloudinaryImage(
                    equipment.imagePublicId
                );
            }

            await Equipment.findByIdAndDelete(
                id
            );

            res.status(200).json({
                success: true,
                message: "Deleted.",
            });
        } catch (error) {
            console.error(
                "Delete Equipment Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Server error.",
            });
        }
    }
);

// ==========================================
// 11. CREATE RENTAL
// ==========================================

app.post(
    "/api/rentals",
    authenticateToken,
    async (req, res) => {
        try {
            const {
                equipmentId,
                startDate,
                endDate,
            } = req.body;

            const renterId =
                req.user.id;

            if (
                !equipmentId ||
                !startDate ||
                !endDate
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Equipment ID, start date, and end date are required.",
                });
            }

            if (
                !isValidObjectId(
                    equipmentId
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid equipment ID.",
                });
            }

            const todayString =
                new Date()
                    .toISOString()
                    .split("T")[0];

            if (
                startDate <
                    todayString ||
                endDate <
                    startDate
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid dates.",
                });
            }

            const equipment =
                await Equipment.findById(
                    equipmentId
                );

            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Equipment not found.",
                });
            }

            if (
                equipment.owner.toString() ===
                renterId
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "You cannot rent your own equipment.",
                });
            }

            if (
                equipment.status !==
                "Available"
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "This equipment is not available.",
                });
            }

            const start =
                new Date(startDate);

            const end =
                new Date(endDate);

            const diffDays =
                Math.ceil(
                    Math.abs(
                        end - start
                    ) /
                        (1000 *
                            60 *
                            60 *
                            24)
                ) + 1;

            const trueTotalCost =
                diffDays *
                equipment.dailyPrice;

            const overlaps =
                await Rental.countDocuments({
                    equipment:
                        equipmentId,

                    status: "Approved",

                    startDate: {
                        $lte: new Date(
                            endDate
                        ),
                    },

                    endDate: {
                        $gte: new Date(
                            startDate
                        ),
                    },
                });

            if (overlaps > 0) {
                return res.status(409).json({
                    success: false,
                    message:
                        "This equipment is already booked for those dates.",
                });
            }

            await Rental.create({
                equipment:
                    equipmentId,

                renter:
                    renterId,

                owner:
                    equipment.owner,

                startDate: start,

                endDate: end,

                totalCost:
                    trueTotalCost,

                status: "Pending",
            });

            res.status(201).json({
                success: true,
                message:
                    "Booking requested!",
            });
        } catch (error) {
            console.error(
                "Create Rental Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Failed to create booking.",
            });
        }
    }
);

// ==========================================
// 12. GET MY RENTALS
// ==========================================

app.get(
    "/api/rentals/my",
    authenticateToken,
    async (req, res) => {
        try {
            const rentals =
                await Rental.find({
                    renter: req.user.id,
                })
                    .populate(
                        "equipment",
                        "category imageUrl"
                    )
                    .populate(
                        "owner",
                        "phoneNumber"
                    )
                    .sort({
                        createdAt: -1,
                    })
                    .lean();

            const data =
                rentals.map((r) => ({
                    _id: r._id,

                    startDate:
                        r.startDate,

                    endDate:
                        r.endDate,

                    status:
                        r.status,

                    category:
                        r.equipment
                            ? r.equipment
                                  .category
                            : "Deleted Equipment",

                    imageUrl:
                        r.equipment
                            ? r.equipment
                                  .imageUrl
                            : null,

                    ownerPhone:
                        r.owner
                            ? r.owner
                                  .phoneNumber
                            : "N/A",
                }));

            res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            console.error(
                "Fetch My Rentals Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Failed to load bookings.",
            });
        }
    }
);

// ==========================================
// 13. GET INCOMING REQUESTS
// ==========================================

app.get(
    "/api/rentals/owner",
    authenticateToken,
    async (req, res) => {
        try {
            const requests =
                await Rental.find({
                    owner: req.user.id,
                })
                    .populate(
                        "equipment",
                        "category imageUrl"
                    )
                    .populate(
                        "renter",
                        "fullName phoneNumber"
                    )
                    .sort({
                        createdAt: -1,
                    })
                    .lean();

            const data =
                requests.map((r) => ({
                    _id: r._id,

                    startDate:
                        r.startDate,

                    endDate:
                        r.endDate,

                    status:
                        r.status,

                    totalCost:
                        r.totalCost,

                    category:
                        r.equipment
                            ? r.equipment
                                  .category
                            : "Deleted Equipment",

                    imageUrl:
                        r.equipment
                            ? r.equipment
                                  .imageUrl
                            : null,

                    renterName:
                        r.renter
                            ? r.renter
                                  .fullName
                            : "Unknown",

                    renterPhone:
                        r.renter
                            ? r.renter
                                  .phoneNumber
                            : "N/A",
                }));

            res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            console.error(
                "Fetch Owner Requests Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Failed to load requests.",
            });
        }
    }
);

// ==========================================
// 14. UPDATE BOOKING STATUS
// ==========================================

app.put(
    "/api/rentals/:rentalId/status",
    authenticateToken,
    async (req, res) => {
        try {
            const {
                rentalId,
            } = req.params;

            if (
                !isValidObjectId(
                    rentalId
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid rental ID.",
                });
            }

            const { status } =
                req.body;

            if (
                !status ||
                ![
                    "Approved",
                    "Rejected",
                ].includes(status)
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        'Status must be "Approved" or "Rejected".',
                });
            }

            const rental =
                await Rental.findById(
                    rentalId
                );

            if (!rental) {
                return res.status(404).json({
                    success: false,
                    message:
                        "Rental not found.",
                });
            }

            if (
                rental.owner.toString() !==
                req.user.id
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Unauthorized.",
                });
            }

            // If approving, make sure there
            // isn't another approved rental
            // overlapping the same dates.
            if (status === "Approved") {
                const overlappingRental =
                    await Rental.findOne({
                        _id: {
                            $ne: rentalId,
                        },

                        equipment:
                            rental.equipment,

                        status: "Approved",

                        startDate: {
                            $lte:
                                rental.endDate,
                        },

                        endDate: {
                            $gte:
                                rental.startDate,
                        },
                    });

                if (overlappingRental) {
                    return res.status(409).json({
                        success: false,
                        message:
                            "Another approved booking already exists for these dates.",
                    });
                }
            }

            rental.status =
                status;

            await rental.save();

            res.status(200).json({
                success: true,
                message:
                    `Status updated to ${status}.`,
            });
        } catch (error) {
            console.error(
                "Update Rental Status Error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Failed to update.",
            });
        }
    }
);

// ==========================================
// CLOUDINARY CONNECTION TEST
// ==========================================

app.get(
    "/test-cloudinary",
    async (req, res) => {
        try {
            const result =
                await cloudinary.api.ping();

            res.status(200).json({
                success: true,
                result,
            });
        } catch (error) {
            console.error(
                "Cloudinary test error:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    error.message,
                http_code:
                    error.http_code,
            });
        }
    }
);

// ==========================================
// CENTRALIZED ERROR HANDLER
// ==========================================

app.use(
    (err, req, res, next) => {
        console.error(
            "Unhandled Error:",
            err
        );

        // Multer errors
        if (
            err instanceof
            multer.MulterError
        ) {
            if (
                err.code ===
                "LIMIT_FILE_SIZE"
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "File too large. Maximum size is 5MB.",
                });
            }

            return res.status(400).json({
                success: false,
                message:
                    "File upload error: " +
                    err.message,
            });
        }

        // Invalid file type
        if (
            err.message &&
            err.message.includes(
                "Invalid file type"
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    err.message,
            });
        }

        // Cloudinary errors
        if (
            err.http_code ||
            err.name ===
                "UnexpectedResponse"
        ) {
            console.error(
                "Cloudinary Error:",
                err
            );

            return res.status(502).json({
                success: false,
                message:
                    "Image upload failed. Please check your Cloudinary configuration.",
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Internal server error.",
        });
    }
);

// ==========================================
// START SERVER
// ==========================================

const PORT =
    process.env.PORT || 3000;

connectDB()
    .then(() => {
        app.listen(
            PORT,
            "0.0.0.0",
            () => {
                console.log(
                    `🚀 Server running on port ${PORT}`
                );
            }
        );
    })
    .catch((error) => {
        console.error(
            "❌ Database connection failed:",
            error
        );

        process.exit(1);
    });
