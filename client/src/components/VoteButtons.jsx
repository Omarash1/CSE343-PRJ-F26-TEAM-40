import { useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../api.js";
import { formatCount } from "../utils/format.js";
import { UpIcon, DownIcon } from "./Icons.jsx";
import "../styles/votes.css";

// The up/down arrows and the score of a post.
// Click an arrow to vote, click the same arrow again to remove your vote.
function VoteButtons(props) {
    const navigate = useNavigate();
    const [score, setScore] = useState(props.post.score);
    const [myVote, setMyVote] = useState(props.post.myVote || 0);

    async function vote(value) {
        const newVote = myVote === value ? 0 : value;
        const oldScore = score;
        const oldVote = myVote;

        // Show the change right away, before the server answers,
        // so the click feels instant (HCI: feedback in under 0.1 s)
        setScore(score - myVote + newVote);
        setMyVote(newVote);

        try {
            const data = await api(`/posts/${props.post._id}/vote`, { method: "PUT", body: { value: newVote } });
            // The server's score is the real one (other people may have voted too)
            setScore(data.score);
            setMyVote(data.myVote);
        } catch (err) {
            // It failed: put the old values back
            setScore(oldScore);
            setMyVote(oldVote);
            if (err.message === "Not logged in") navigate("/login");
        }
    }

    let className = "pill vote-pill";
    if (myVote === 1) className += " upvoted";
    if (myVote === -1) className += " downvoted";

    return (
        <div className={className}>
            <button className="icon-btn upvote" aria-label="Upvote" aria-pressed={myVote === 1} onClick={() => vote(1)}>
                <UpIcon />
            </button>
            <span className="vote-count">{formatCount(score)}</span>
            <button className="icon-btn downvote" aria-label="Downvote" aria-pressed={myVote === -1} onClick={() => vote(-1)}>
                <DownIcon />
            </button>
        </div>
    );
}

export default VoteButtons;
