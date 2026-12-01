-- CreateTable
CREATE TABLE `Boat` (
    `id` CHAR(36) NOT NULL,
    `serviceSlug` VARCHAR(80) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` VARCHAR(1000) NOT NULL DEFAULT '',
    `photo` VARCHAR(191) NOT NULL DEFAULT '',
    `length` VARCHAR(40) NOT NULL DEFAULT '',
    `capacity` INTEGER NOT NULL DEFAULT 0,
    `pricePerHour` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('AVAILABLE', 'BOOKED', 'MAINTENANCE', 'HIDDEN') NOT NULL DEFAULT 'AVAILABLE',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `updatedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Boat_serviceSlug_status_sortOrder_idx`(`serviceSlug`, `status`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
