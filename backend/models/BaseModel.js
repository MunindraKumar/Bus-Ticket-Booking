import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/db.js';

function getValueByPath(obj, path) {
  if (!path) return undefined;
  const keys = path.split('.');
  return keys.reduce((value, key) => (value && typeof value === 'object' ? value[key] : undefined), obj);
}

function setValueByPath(obj, path, value) {
  const keys = path.split('.');
  const lastKey = keys.pop();
  let pointer = obj;
  keys.forEach((key) => {
    if (!pointer[key] || typeof pointer[key] !== 'object') {
      pointer[key] = {};
    }
    pointer = pointer[key];
  });
  pointer[lastKey] = value;
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeQueryKey(key) {
  return key === '_id' ? 'id' : key;
}

function matchesCondition(actual, condition) {
  if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
    if (condition.$regex) {
      const flags = condition.$options || '';
      const regex = new RegExp(condition.$regex, flags);
      return typeof actual === 'string' && regex.test(actual);
    }
    if (condition.$gte !== undefined && actual < condition.$gte) return false;
    if (condition.$gt !== undefined && actual <= condition.$gt) return false;
    if (condition.$lte !== undefined && actual > condition.$lte) return false;
    if (condition.$lt !== undefined && actual >= condition.$lt) return false;
    if (condition.$in) {
      if (!Array.isArray(condition.$in)) return false;
      return condition.$in.some((val) => actual === val || (Array.isArray(actual) && actual.includes(val)));
    }
    if (condition.$all) {
      if (!Array.isArray(actual)) return false;
      return condition.$all.every((val) => actual.includes(val));
    }
    if (condition.$ne !== undefined) return actual !== condition.$ne;
    if (condition.$exists !== undefined) return condition.$exists ? actual !== undefined : actual === undefined;
    return Object.keys(condition).every((key) => matchesCondition(actual, condition[key]));
  }

  if (Array.isArray(actual)) {
    return actual.includes(condition);
  }

  return actual === condition;
}

function matchesQuery(item, query) {
  if (!query || Object.keys(query).length === 0) {
    return true;
  }

  return Object.entries(query).every(([key, condition]) => {
    if (key === '$or' && Array.isArray(condition)) {
      return condition.some((subQuery) => matchesQuery(item, subQuery));
    }

    const normalizedKey = normalizeQueryKey(key);
    const actual = getValueByPath(item, normalizedKey);
    return matchesCondition(actual, condition);
  });
}

function pickFields(item, fields) {
  if (!fields) return item;
  const keys = fields.split(' ').filter(Boolean);
  if (keys.length === 0) return item;
  return keys.reduce((picked, key) => {
    if (item[key] !== undefined) {
      picked[key] = item[key];
    }
    return picked;
  }, {});
}

function removeField(item, removePath) {
  const keys = removePath.split('.');
  const lastKey = keys.pop();
  let pointer = item;
  keys.forEach((key) => {
    if (!pointer[key] || typeof pointer[key] !== 'object') {
      pointer = null;
      return;
    }
    pointer = pointer[key];
  });
  if (pointer && Object.prototype.hasOwnProperty.call(pointer, lastKey)) {
    delete pointer[lastKey];
  }
}

class Document {
  constructor(Model, data) {
    this._Model = Model;
    Object.assign(this, data);
  }

  async save() {
    return this._Model._save(this);
  }
}

class Query {
  constructor(Model, query = {}, options = {}) {
    this.Model = Model;
    this.query = query;
    this.sortSpec = null;
    this.skipCount = 0;
    this.limitCount = null;
    this.populateSpecs = [];
    this.single = options.single || false;
  }

  sort(sortSpec) {
    this.sortSpec = sortSpec;
    return this;
  }

  skip(count) {
    this.skipCount = count;
    return this;
  }

  limit(count) {
    this.limitCount = count;
    return this;
  }

  select() {
    return this;
  }

  populate(path, fields) {
    this.populateSpecs.push({ path, fields });
    return this;
  }

  async exec() {
    const results = await this.Model._query(this.query, this.sortSpec, this.skipCount, this.limitCount);
    if (this.populateSpecs.length === 0) {
      return this.single ? results[0] || null : results;
    }
    const populated = await this.Model._populate(results, this.populateSpecs);
    return this.single ? populated[0] || null : populated;
  }

  async execSingle() {
    const results = await this.exec();
    if (Array.isArray(results)) {
      return results[0] || null;
    }
    return results;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

export default class BaseModel {
  static tableName = '';
  static associations = {};
  static documentMethods = {};

  static _normalizeQuery(query = {}) {
    const normalized = {};
    Object.entries(query).forEach(([key, value]) => {
      const normalizedKey = normalizeQueryKey(key);
      normalized[normalizedKey] = value;
    });
    return normalized;
  }

  static _parseRow(row) {
    const parsed = JSON.parse(row.data || '{}');
    parsed.id = row.id;
    parsed._id = row.id;
    parsed.createdAt = row.createdAt;
    parsed.updatedAt = row.updatedAt;
    return this._wrap(parsed);
  }

  static _wrap(data) {
    const doc = new Document(this, deepClone(data));
    Object.entries(this.documentMethods).forEach(([key, value]) => {
      doc[key] = value;
    });
    return doc;
  }

  static _serialize(data) {
    const clone = deepClone(data);
    delete clone._Model;
    delete clone._id;
    return JSON.stringify(clone);
  }

  static _queryAll() {
    const rows = db.prepare(`SELECT * FROM ${this.tableName}`).all();
    return rows.map((row) => {
      const parsed = JSON.parse(row.data || '{}');
      parsed.id = row.id;
      parsed._id = row.id;
      parsed.createdAt = row.createdAt;
      parsed.updatedAt = row.updatedAt;
      return parsed;
    });
  }

  static _query(query = {}, sortSpec = null, skipCount = 0, limitCount = null) {
    const normalizedQuery = this._normalizeQuery(query);
    let items = this._queryAll().filter((item) => matchesQuery(item, normalizedQuery));

    if (sortSpec) {
      items.sort((a, b) => {
        for (const [field, order] of Object.entries(sortSpec)) {
          const valueA = getValueByPath(a, field);
          const valueB = getValueByPath(b, field);
          if (valueA < valueB) return order === -1 ? 1 : -1;
          if (valueA > valueB) return order === -1 ? -1 : 1;
        }
        return 0;
      });
    }

    if (skipCount) {
      items = items.slice(skipCount);
    }
    if (limitCount !== null && limitCount !== undefined) {
      items = items.slice(0, limitCount);
    }

    return items.map((item) => this._wrap(item));
  }

  static async _populate(results, populateSpecs) {
    if (!results) return results;
    const documents = Array.isArray(results) ? results : [results];

    for (const doc of documents) {
      for (const spec of populateSpecs) {
        const associationModel = this.associations?.[spec.path];
        if (!associationModel) {
          continue;
        }

        const reference = getValueByPath(doc, spec.path);
        if (reference === undefined || reference === null) {
          continue;
        }

        if (Array.isArray(reference)) {
          const populated = await Promise.all(reference.map(async (ref) => {
            if (!ref) return null;
            const id = typeof ref === 'object' ? ref.id || ref._id : ref;
            const item = await associationModel.findById(id);
            return spec.fields ? pickFields(item, spec.fields) : item;
          }));
          setValueByPath(doc, spec.path, populated);
        } else {
          const id = typeof reference === 'object' ? reference.id || reference._id : reference;
          const item = await associationModel.findById(id);
          setValueByPath(doc, spec.path, spec.fields ? pickFields(item, spec.fields) : item);
        }
      }
    }

    return Array.isArray(results) ? documents : documents[0] || null;
  }

  static _normalizeRefs(data) {
    Object.entries(this.associations || {}).forEach(([path]) => {
      const value = getValueByPath(data, path);
      if (value === undefined || value === null) {
        return;
      }
      if (Array.isArray(value)) {
        setValueByPath(data, path, value.map((item) => (item && typeof item === 'object' ? item.id || item._id || item : item)));
      } else if (typeof value === 'object') {
        setValueByPath(data, path, value.id || value._id || value);
      }
    });
  }

  static _applyUpdate(data, update) {
    const newData = deepClone(data);
    if (update.$set) {
      Object.entries(update.$set).forEach(([key, value]) => {
        setValueByPath(newData, key, value);
      });
    }
    if (update.$inc) {
      Object.entries(update.$inc).forEach(([key, value]) => {
        const current = getValueByPath(newData, key) || 0;
        setValueByPath(newData, key, current + value);
      });
    }
    if (update.$push) {
      Object.entries(update.$push).forEach(([key, value]) => {
        const current = getValueByPath(newData, key);
        if (!Array.isArray(current)) {
          setValueByPath(newData, key, [value]);
        } else {
          current.push(value);
        }
      });
    }
    Object.entries(update).forEach(([key, value]) => {
      if (!key.startsWith('$')) {
        setValueByPath(newData, key, value);
      }
    });
    return newData;
  }

  static async _save(doc) {
    const data = deepClone(doc);
    delete data._Model;

    data.id = data.id || data._id || uuidv4();
    data._id = data.id;
    data.updatedAt = new Date().toISOString();
    data.createdAt = data.createdAt || data.updatedAt;

    this._normalizeRefs(data);
    await this.beforeSave?.(data);

    const serialized = this._serialize(data);
    db.prepare(`INSERT OR REPLACE INTO ${this.tableName} (id, data, createdAt, updatedAt) VALUES (?, ?, ?, ?)`)
      .run(data.id, serialized, data.createdAt, data.updatedAt);

    return this._wrap(data);
  }

  static async beforeSave(data) {
    return data;
  }

  static async create(data) {
    const prepared = deepClone(data);
    prepared.id = prepared.id || uuidv4();
    prepared._id = prepared.id;
    prepared.createdAt = new Date().toISOString();
    prepared.updatedAt = prepared.createdAt;
    this._normalizeRefs(prepared);
    await this.beforeSave(prepared);
    const serialized = this._serialize(prepared);
    db.prepare(`INSERT INTO ${this.tableName} (id, data, createdAt, updatedAt) VALUES (?, ?, ?, ?)`)
      .run(prepared.id, serialized, prepared.createdAt, prepared.updatedAt);
    return this._wrap(prepared);
  }

  static find(query = {}) {
    return new Query(this, query, { single: false });
  }

  static findOne(query = {}) {
    return new Query(this, query, { single: true }).limit(1);
  }

  static async findById(id) {
    if (!id) return null;
    return await this.findOne({ id }).execSingle();
  }

  static async findByIdAndUpdate(id, update, options = {}) {
    const item = await this.findById(id);
    if (!item) return null;
    const updatedData = this._applyUpdate(item, update);
    const updatedDoc = this._wrap(updatedData);
    await updatedDoc.save();
    return options.new === false ? item : updatedDoc;
  }

  static async findOneAndUpdate(query, update, options = {}) {
    const item = await this.findOne(query).execSingle();
    if (!item) return null;
    const updatedData = this._applyUpdate(item, update);
    const updatedDoc = this._wrap(updatedData);
    await updatedDoc.save();
    return options.new === false ? item : updatedDoc;
  }

  static async countDocuments(query = {}) {
    const normalizedQuery = this._normalizeQuery(query);
    return this._queryAll().filter((item) => matchesQuery(item, normalizedQuery)).length;
  }

  static async deleteMany(query = {}) {
    if (!query || Object.keys(query).length === 0) {
      return db.prepare(`DELETE FROM ${this.tableName}`).run();
    }
    const idsToDelete = this._query(query).map((item) => item.id);
    const stmt = db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`);
    idsToDelete.forEach((id) => stmt.run(id));
    return { deletedCount: idsToDelete.length };
  }

  static async aggregate(pipeline = []) {
    let results = this._queryAll();

    for (const stage of pipeline) {
      if (stage.$match) {
        results = results.filter((item) => matchesQuery(item, stage.$match));
      }

      if (stage.$group) {
        const groups = {};
        Object.entries(results).forEach(([, item]) => {
          const keyPath = stage.$group._id;
          const groupKey = typeof keyPath === 'string' ? getValueByPath(item, keyPath.replace(/^\$/, '')) : null;
          const groupId = JSON.stringify(groupKey);
          if (!groups[groupId]) {
            groups[groupId] = { _id: groupKey, ...stage.$group };
            Object.keys(stage.$group).forEach((field) => {
              if (field !== '_id') {
                const accumulator = stage.$group[field];
                if (accumulator.$sum !== undefined) groups[groupId][field] = 0;
                if (accumulator.$avg !== undefined) groups[groupId][field] = { total: 0, count: 0 };
                if (accumulator.$min !== undefined) groups[groupId][field] = Infinity;
                if (accumulator.$max !== undefined) groups[groupId][field] = -Infinity;
              }
            });
          }
          Object.entries(stage.$group).forEach(([field, accumulator]) => {
            if (field === '_id') return;
            const value = getValueByPath(item, accumulator.$sum || accumulator.$avg || accumulator.$min || accumulator.$max || field);
            if (accumulator.$sum !== undefined) groups[JSON.stringify(groupKey)][field] += value || 0;
            if (accumulator.$avg !== undefined) {
              groups[JSON.stringify(groupKey)][field].total += value || 0;
              groups[JSON.stringify(groupKey)][field].count += 1;
            }
            if (accumulator.$min !== undefined) {
              groups[JSON.stringify(groupKey)][field] = Math.min(groups[JSON.stringify(groupKey)][field], value || 0);
            }
            if (accumulator.$max !== undefined) {
              groups[JSON.stringify(groupKey)][field] = Math.max(groups[JSON.stringify(groupKey)][field], value || 0);
            }
          });
        });
        results = Object.values(groups).map((group) => {
          Object.entries(stage.$group).forEach(([field, accumulator]) => {
            if (accumulator.$avg !== undefined) {
              group[field] = group[field].count === 0 ? 0 : group[field].total / group[field].count;
            }
          });
          return group;
        });
      }

      if (stage.$sort) {
        results.sort((a, b) => {
          for (const [field, order] of Object.entries(stage.$sort)) {
            const aValue = getValueByPath(a, field);
            const bValue = getValueByPath(b, field);
            if (aValue < bValue) return order === -1 ? 1 : -1;
            if (aValue > bValue) return order === -1 ? -1 : 1;
          }
          return 0;
        });
      }

      if (stage.$limit !== undefined) {
        results = results.slice(0, stage.$limit);
      }
    }

    return results;
  }
}
