const fs = require("fs/promises");
const path = require("path");

const fail = (status, message) => Object.assign(new Error(message), { status });
const removeFile = (dir, name) =>
    name && fs.unlink(path.join(__dirname, "../uploads", dir, name)).catch(() => {});

module.exports = ({ Model, key, plural, label, fields, populate = [], prepare, blockers = [], file }) => {
    const find = async (id) => {
        const doc = await Model.findById(id);
        if (!doc) throw fail(404, `${label} not found`);
        return doc;
    };
    const pick = (req) => {
        const data = {};
        fields.forEach((f) => req.body?.[f] !== undefined && (data[f] = req.body[f]));
        if (file && req.file) data[file.field] = req.file.filename;
        return data;
    };
    return {
        add: async (req, res) => {
            const data = pick(req);
            if (prepare) await prepare(data);
            const doc = await Model.create(data);
            res.status(201).json({ success: true, message: `${label} added`, [key]: doc });
        },
        list: async (req, res) => {
            const docs = await Model.find().populate(populate).sort({ createdAt: -1 });
            res.json({ success: true, total: docs.length, [plural]: docs });
        },
        get: async (req, res) => {
            const doc = await find(req.params.id);
            res.json({ success: true, [key]: await doc.populate(populate) });
        },
        update: async (req, res) => {
            const doc = await find(req.params.id);
            const data = pick(req);
            const oldFile = file && doc[file.field];
            if (prepare) await prepare(data, doc);
            doc.set(data);
            await doc.save();
            if (file && req.file) await removeFile(file.dir, oldFile);
            res.json({ success: true, message: `${label} updated`, [key]: doc });
        },
        remove: async (req, res) => {
            const doc = await find(req.params.id);
            for (const [Other, field, name] of blockers) {
                if (await Other.exists({ [field]: doc._id }))
                    throw fail(409, `Cannot delete: ${name} are linked to this ${label.toLowerCase()}`);
            }
            await doc.deleteOne();
            if (file) await removeFile(file.dir, doc[file.field]);
            res.json({ success: true, message: `${label} deleted` });
        }
    };
};
module.exports.fail = fail;
