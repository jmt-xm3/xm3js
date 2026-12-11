const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const fs = require('node:fs/promises');
const path = require('node:path');
const { analyticsOwnerId } = require('../../config.json');

const analyticsPath = path.join(__dirname, '..', '..', 'analytics.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('analytics')
        .setDescription('View bot request analytics'),

    async execute(interaction) {
        if (!analyticsOwnerId) {
            console.error('analyticsOwnerId is missing from config.json.');
            return interaction.reply({
                content: 'Analytics owner is not configured.',
                flags: MessageFlags.Ephemeral,
            });
        }

        if (interaction.user.id !== analyticsOwnerId) {
            return interaction.reply({
                content: 'Only the bot owner can view analytics.',
                flags: MessageFlags.Ephemeral,
            });
        }

        let analytics;
        try {
            analytics = JSON.parse(await fs.readFile(analyticsPath, 'utf8'));
        } catch (error) {
            if (error.code === 'ENOENT') {
                return interaction.reply({
                    content: 'No analytics have been recorded yet.',
                    flags: MessageFlags.Ephemeral,
                });
            }
            throw error;
        }

        const commandCounts = Object.entries(analytics.totalByCommand)
            .sort(([, first], [, second]) => second - first)
            .map(([name, count]) => `/${name}: ${count}`)
            .join('\n') || 'No commands recorded.';
        const recentDays = Object.entries(analytics.daily)
            .sort(([first], [second]) => second.localeCompare(first))
            .slice(0, 7)
            .map(([date, data]) => `${date}: ${data.totalRequests}`)
            .join('\n') || 'No daily data recorded.';

        const embed = new EmbedBuilder()
            .setTitle('Bot request analytics')
            .setDescription(`Lifetime requests: **${analytics.totalRequests}**`)
            .addFields(
                { name: 'Requests by command (all time)', value: commandCounts },
                { name: 'Daily requests (last 7 recorded days, UTC)', value: recentDays },
            );

        return interaction.reply({
            embeds: [embed],
            files: [analyticsPath],
            flags: MessageFlags.Ephemeral,
        });
    },
};
