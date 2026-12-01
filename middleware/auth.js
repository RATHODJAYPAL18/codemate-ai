
import jwt from "jsonwebtoken";

export default function authenticate(req, res, next) {

    const token = req.cookies?.codemate_token;

    if (!token) {
        return res.status(401).json({
            error: "Please login to continue."
        });
    }

    try {
        req.user = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        next();

    } catch (error) {

        return res.status(401).json({
            error: "Session expired. Please login again."
        });

    }
}

