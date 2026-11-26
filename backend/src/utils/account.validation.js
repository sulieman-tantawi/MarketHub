const {
    ValidationError
} = require('./auth.validation');

function validateAccountId(value) {

    if (
        typeof value !== 'string' &&
        typeof value !== 'number'
    ) {
        throw new ValidationError('Account ID is required');
    }

    if (
        typeof value === 'number' &&
        !Number.isSafeInteger(value)
    ) {
        throw new ValidationError('Invalid account ID');
    }

    const id = String(value);

    if (!/^[1-9]\d{0,19}$/.test(id)) {
        throw new ValidationError('Invalid account ID');
    }

    return id;
}

function validateSingleField(body, field) {

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        throw new ValidationError('Invalid request body');
    }

    const keys = Object.keys(body);

    if (
        keys.length !== 1 ||
        keys[0] !== field
    ) {
        throw new ValidationError(
            'Request contains unsupported fields'
        );
    }
}

function validateRoleUpdate(body, allowedRoles) {

    validateSingleField(body, 'role');

    if (
        typeof body.role !== 'string' ||
        !allowedRoles.includes(body.role)
    ) {
        throw new ValidationError('Invalid account role');
    }

    return {
        role: body.role
    };
}

function validateStatusUpdate(body) {

    validateSingleField(body, 'isActive');

    if (typeof body.isActive !== 'boolean') {
        throw new ValidationError(
            'Account status must be a boolean'
        );
    }

    return {
        isActive: body.isActive
    };
}

module.exports = {
    validateAccountId,
    validateRoleUpdate,
    validateStatusUpdate
};