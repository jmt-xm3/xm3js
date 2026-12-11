const { Events, MessageFlags } = require('discord.js');
const fs = require('node:fs/promises');
const path = require('node:path');

const analyticsPath = path.join(__dirname, '..', 'analytics.json');
let analyticsQueue = Promise.resolve();

module.exports = {
	name: Events.InteractionCreate,
	async execute(interaction) {
		const command = interaction.client.commands.get(interaction.commandName);

		if (!command) {
			console.error(`No command matching ${interaction.commandName} was found.`);
			return;
		}

        if (interaction.isAutocomplete()) {
            const command = interaction.client.commands.get(interaction.commandName);
    
            if (!command) {
                console.error(`No command matching ${interaction.commandName} was found.`);
                return;
            }
    
            try {
                await command.autocomplete(interaction);
            } catch (error) {
                console.error(error);
            }
        } else if (interaction.isChatInputCommand()) {
            await recordRequest(interaction.commandName);
            try {
                await command.execute(interaction);
            } catch (error) {
                console.error(error);
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral });
                } else {
                    await interaction.reply({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral });
                }
            }
        }
	},
};

function recordRequest(commandName) {
    analyticsQueue = analyticsQueue.then(async () => {
        let analytics;
        try {
            analytics = JSON.parse(await fs.readFile(analyticsPath, 'utf8'));
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
            analytics = { totalRequests: 0, totalByCommand: {}, daily: {} };
        }

        const today = new Date().toISOString().slice(0, 10);
        analytics.totalRequests += 1;
        analytics.totalByCommand[commandName] = (analytics.totalByCommand[commandName] || 0) + 1;

        if (!analytics.daily[today]) {
            analytics.daily[today] = { totalRequests: 0, commands: {} };
        }
        analytics.daily[today].totalRequests += 1;
        analytics.daily[today].commands[commandName] = (analytics.daily[today].commands[commandName] || 0) + 1;

        await fs.writeFile(analyticsPath, `${JSON.stringify(analytics, null, 2)}\n`, 'utf8');
    }).catch(error => {
        console.error('Failed to record command analytics:', error);
    });

    return analyticsQueue;
}