-- AlterTable
ALTER TABLE `categories` MODIFY `icon` VARCHAR(16) NOT NULL DEFAULT '💭';

-- AlterTable
ALTER TABLE `thoughts` ADD COLUMN `groupId` VARCHAR(191) NULL,
    ADD COLUMN `isFavorite` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `usageStatus` ENUM('unused', 'next_use', 'used', 'revisit') NOT NULL DEFAULT 'unused',
    MODIFY `visibility` ENUM('private', 'unlisted', 'group', 'public') NOT NULL DEFAULT 'private';

-- AlterTable
ALTER TABLE `users` ADD COLUMN `phone` VARCHAR(24) NULL;

-- CreateTable
CREATE TABLE `user_groups` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(300) NULL,
    `inviteCode` VARCHAR(24) NOT NULL,
    `creatorId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `user_groups_slug_key`(`slug`),
    UNIQUE INDEX `user_groups_inviteCode_key`(`inviteCode`),
    INDEX `user_groups_creatorId_idx`(`creatorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_group_members` (
    `groupId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `role` ENUM('owner', 'admin', 'member') NOT NULL DEFAULT 'member',
    `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `user_group_members_userId_idx`(`userId`),
    PRIMARY KEY (`groupId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `thoughts_authorId_isFavorite_usageStatus_idx` ON `thoughts`(`authorId`, `isFavorite`, `usageStatus`);

-- CreateIndex
CREATE INDEX `thoughts_groupId_visibility_createdAt_idx` ON `thoughts`(`groupId`, `visibility`, `createdAt`);

-- CreateIndex
CREATE UNIQUE INDEX `users_phone_key` ON `users`(`phone`);

-- AddForeignKey
ALTER TABLE `thoughts` ADD CONSTRAINT `thoughts_groupId_fkey` FOREIGN KEY (`groupId`) REFERENCES `user_groups`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_groups` ADD CONSTRAINT `user_groups_creatorId_fkey` FOREIGN KEY (`creatorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_group_members` ADD CONSTRAINT `user_group_members_groupId_fkey` FOREIGN KEY (`groupId`) REFERENCES `user_groups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_group_members` ADD CONSTRAINT `user_group_members_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
