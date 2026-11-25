const { ValidationError } = require('./auth.validation');

function validateProfileUpdate(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new ValidationError('Invalid request body');
    }

    const allowedFields = ['fullName'];

    const invalidFields = Object.keys(body).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        throw new ValidationError(
            'Request contains fields that cannot be updated'
        );
    }

    const { fullName } = body;

    if (typeof fullName !== 'string') {
        throw new ValidationError('Full name is required');
    }

    const normalizedName = fullName.trim();

    if (normalizedName.length < 2 || normalizedName.length > 100) {
        throw new ValidationError(
            'Full name must be between 2 and 100 characters'
        );
    }

    return {
        fullName: normalizedName
    };
}

module.exports = {
    validateProfileUpdate
};