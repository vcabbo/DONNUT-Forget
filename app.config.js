// app.json holds all settings. This only adds the folder name when the website is built (scripts/website/build.sh).
module.exports = ({ config }) => (process.env.WEBSITE_FOLDER ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEBSITE_FOLDER } } : config);
