const { SlashCommandBuilder } = require('discord.js');
const { PythonShell } = require('python-shell');
const gf = require('./get_folders.js');
const fs = require('fs');
const path = require('path');
const {sanitizeHexColor} = require("./get_folders"); // For handling file operations

module.exports = {
    data: new SlashCommandBuilder()
        .setName('revhelmet')
        .setDescription('Generates a REVSPORT International branded helmet for iRacing')
        .addStringOption(option =>
            option.setName('design')
                .setDescription('Design to search for')
                .setRequired(true)
                .setAutocomplete(true))
        .addStringOption(option =>
            option.setName('colour1')
                .setDescription('Hexadecimal value')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('colour2')
                .setDescription('Hexadecimal value')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('colour3')
                .setDescription('Hexadecimal value')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('visorcolour')
                .setDescription('Visor for helmet')
                .setRequired(true)
                .setAutocomplete(true))
        .addStringOption(option =>
            option.setName('sponsor')
                .setDescription('Sponsor for helmet')
                .setRequired(true)
                .setAutocomplete(true))
        .addStringOption(option =>
            option.setName('visorstrip')
                .setDescription('Sunstrip for helmet')
                .setRequired(true)
                .setAutocomplete(true)),



    async autocomplete(interaction) {
        const focusedOption = interaction.options.getFocused(true);
        const focusedValue = focusedOption.value.toLowerCase();
        const directories = {
            visorcolour: 'visors',
            sponsor: 'sponsors',
            visorstrip: 'strips'
        };

        try {
            let choices;
            if (directories[focusedOption.name]) {
                choices = await gf.getPngChoices(path.join(__dirname, 'helmet', directories[focusedOption.name]));
                if (focusedOption.name === 'sponsor') {
                    choices.unshift({ name: 'None', value: 'None' });
                }
            } else if (focusedOption.name === 'design') {
                const designs = await gf.getFiles(path.join(__dirname, 'helmet', 'designs'));
                choices = designs
                    .map(choice => ({ name: choice, value: choice }))
                    .sort((a, b) => {
                        const aIsCustom = a.name.toLowerCase().startsWith('custom ');
                        const bIsCustom = b.name.toLowerCase().startsWith('custom ');
                        return Number(bIsCustom) - Number(aIsCustom) || a.name.localeCompare(b.name);
                    });
            } else {
                return await interaction.respond([]);
            }

            const filtered = choices
                .filter(choice => choice.name.toLowerCase().includes(focusedValue))
                .slice(0, 25);

            await interaction.respond(filtered);
        } catch (error) {
            console.error(`Error fetching ${focusedOption.name} options:`, error);
            await interaction.respond([]);
        }
    },

    async execute(interaction) {
        // Defer the reply to give the bot more time to process the Python script
        await interaction.deferReply();

        // Get the options from the interaction
        const uid = interaction.user.id;
        const design = interaction.options.getString('design');
        const valid_designs = await gf.getFiles(path.join(__dirname, 'helmet', 'designs'));
        const visor_strip = interaction.options.getString('visorstrip');
        const sponsor = interaction.options.getString('sponsor');

        if (!valid_designs.includes(design)) {
            return interaction.editReply('Invalid design selection. Please choose from the available options.');
        }
        // Declare variables outside try block
        let colour1, colour2, colourv, colour3

        try {
            colour1 = sanitizeHexColor(interaction.options.getString('colour1'));
            colour2 = sanitizeHexColor(interaction.options.getString('colour2'));
            colourv = interaction.options.getString('visorcolour');
            colour3 = sanitizeHexColor(interaction.options.getString('colour3'));
        } catch(error) {
            return await interaction.editReply("Please enter six digit hexadecimal values, eg #FFAABB or #112233");
        }


        // Set up PythonShell options
        const options = {
            mode: 'text',
            //pythonPath: 'py',
            pythonOptions: ['-u'], // Unbuffered stdout
            args: [design,colour1,colour2,colour3,colourv,visor_strip,uid,"0",sponsor], // Pass car and finish as arguments to the Python script
        };

        const pyshell = new PythonShell('./commands/livery/helmet_script.py', options);
        console.log(uid, "requested",design)
        pyshell.stdout.on('data', async data => {
            // Log the results from the Python script
            console.log('Python script output:', data);
            const outputPath = data.toString().trim(); // Remove any whitespace/newlines
            const normalizedPath = outputPath.replace(/\\/g, '/'); // Convert to forward slashes

            // Extract just the filename
            const fileName = normalizedPath.substring(normalizedPath.lastIndexOf('/') + 1);
            const parsedFileName = path.parse(fileName);
            const visorFileName = `${parsedFileName.name}visor${parsedFileName.ext}`;
            const filePath = path.join(__dirname, 'temp', fileName);
            const visorFilePath = path.join(__dirname, 'temp', visorFileName);
            // Check if the file exists
            if (!fs.existsSync(filePath)) {
                console.log('Livery file could not be found at',filePath)
                return await interaction.editReply('The livery file could not be found.');
            }
            // Check if the file exists
            else{
            console.log('File found at:',filePath)
            await interaction.editReply({
                content: 'Helmet generated successfully!',
                files: [filePath], // Attach the file
            })}

            fs.unlink(filePath, function (err) {
                if (err) {
                    console.error(`Failed to delete ${filePath}:`, err);
                }
            })
            fs.unlink(visorFilePath, function (err) {
                    if (err) {
                        console.error(`Failed to delete ${visorFilePath}:`, err);
                    }
            });
        });

        pyshell.end(async err => {
            if (err) {
                console.error('Error running Python script:', err);
                return await interaction.editReply('An error occurred while generating the livery.');
            }
        });
    },
};


