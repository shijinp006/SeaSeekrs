-- CreateTable
CREATE TABLE `Amenity` (
    `id` CHAR(36) NOT NULL,
    `icon` VARCHAR(30) NOT NULL DEFAULT '',
    `title` VARCHAR(40) NOT NULL,
    `text` VARCHAR(120) NOT NULL DEFAULT '',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `updatedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Amenity_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
