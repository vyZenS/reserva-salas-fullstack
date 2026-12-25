const DOMAINS = ['utalca.cl', 'alumnos.utalca.cl', 'gmail.com', 'outlook.com', 'demo.local'];

const validateEmailDomain = (email) => {
    if (!email || !email.includes('@')) return false;
    const domain = email.split('@')[1]?.toLowerCase();
    return DOMAINS.includes(domain);
};

module.exports = { validateEmailDomain };