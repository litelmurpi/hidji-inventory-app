import Joi from 'joi';

const code = Joi.string().pattern(/^[A-Z][A-Z0-9_-]{0,31}$/);
export const uuid = Joi.string().pattern(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
const quantity = Joi.number().min(0).max(1e9).precision(4);
export const rupiah = Joi.number().integer().min(0).max(2_147_483_647);
const text = Joi.string().custom((value, helpers) =>
  value.trim().length > 0 && value.trim().length <= 100 && !value.includes('\0')
    ? value : helpers.error('any.invalid'));

const password = Joi.string().max(72, 'utf8');
const loginEmail = Joi.string().max(64).email({ tlds: { allow: false } });
const editableMaterial = Joi.object({
  name: text,
  category: text,
  minimum_stock: quantity,
  pack_size: quantity.greater(0).allow(null),
  supplier_id: text.allow(null),
});
const stockFields = { client_request_id: uuid.required(), material_id: code.required() };
const recipe = Joi.array().items(Joi.object({
  material_id: code.required(),
  quantity: quantity.greater(0).required(),
}).unknown()).max(100).unique('material_id');

export const variantUpdate = Joi.object({
  label: text,
  price: rupiah.greater(0),
  active: Joi.boolean(),
  recipe_verified: Joi.boolean(),
  recipe: Joi.when('recipe_verified', { is: Joi.valid(true).required(), then: recipe.min(1), otherwise: recipe }),
}).with('recipe_verified', 'recipe').min(1);

const variantCreate = variantUpdate.keys({ code })
  .fork(['code', 'label', 'price'], field => field.required());

export const schemas = {
  variantCreate,
  login: Joi.object({
    username: Joi.string().custom((v, h) => v.trim() && v.trim().length <= 64 ? v : h.error('any.invalid')).required(),
    password: password.required(),
  }).unknown(),
  register: Joi.object({
    full_name: text,
    username: Joi.string().custom((value, helpers) => {
      const login = value.trim();
      return /^[a-z0-9._-]{3,64}$/i.test(login) || !loginEmail.validate(login).error
        ? value : helpers.error('any.invalid');
    }).required(),
    password: password.custom((value, helpers) =>
      [...value].length >= 12 ? value : helpers.error('string.min', { limit: 12 })).required(),
  }),
  credentialsUpdate: Joi.object({
    current_password: password.required(),
    login_email: loginEmail,
    new_password: password.min(12).invalid(Joi.ref('current_password')),
  }).or('login_email', 'new_password'),
  approval: Joi.object({ status: Joi.string().valid('approved', 'rejected').required() }),
  materialCreate: editableMaterial.keys({ id: code, unit: Joi.string().valid('gram', 'ml', 'pcs') })
    .fork(['id', 'name', 'category', 'unit', 'minimum_stock'], field => field.required()),
  materialUpdate: editableMaterial.min(1),
  stockIn: Joi.object({ ...stockFields, quantity: quantity.greater(0).required() }).unknown(),
  stockBatch: Joi.object({
    client_request_id: uuid.required(),
    items: Joi.array().items(Joi.object({
      material_id: code.required(), quantity: quantity.greater(0).required(), note: text,
    })).min(1).max(100).unique('material_id').required(),
  }),
  adjustment: Joi.object({ ...stockFields, expected_stock: quantity.required(), counted_stock: quantity.required(), reason: text.required() }),
  menuCreate: Joi.object({
    id: code.required(), name: text.required(), category: text.required(),
    variants: Joi.array().items(variantCreate)
      .min(1).max(24).unique('code').required(),
  }).unknown(),
  menuUpdate: Joi.object({ name: text, category: text, active: Joi.boolean() }).min(1),
  checkout: Joi.object({
    client_request_id: uuid.required(),
    payment_method: Joi.string().valid('cash', 'qr').required(),
    items: Joi.array().items(Joi.object({
      menu_id: code.required(), variant: code.required(), qty: Joi.number().integer().min(1).max(100).required(),
    }).unknown()).min(1).max(50).required(),
  }).unknown(),
  withdrawal: Joi.object({ client_request_id: uuid.required(), amount: rupiah.greater(0).required() }),
  chat: Joi.object({
    text: Joi.string().custom((v, h) => {
      const length = [...v.trim()].length;
      return length >= 1 && length <= 1000 ? v : h.error('any.invalid');
    }).required(),
  }).unknown(),
};

export function validationError(schema, value) {
  return schema.validate(value, { convert: false, abortEarly: false }).error;
}

export function validateBody(schema, sendError, message, missingMessage) {
  return (req, res, next) => {
    const error = validationError(schema, req.body ?? {});
    if (!error) return next();
    if (missingMessage && error.details.some(({ type }) => type === 'any.required')) {
      return sendError(res, 400, 'BAD_REQUEST', missingMessage);
    }
    return sendError(res, 422, 'VALIDATION_ERROR', message);
  };
}
