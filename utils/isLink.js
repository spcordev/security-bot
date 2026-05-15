function isLink(text) {

    const urlRegex = /(https?:\/\/[^\s]+)/g;

    return urlRegex.test(text);
}

module.exports = isLink;