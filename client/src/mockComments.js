const mockComments = [
    {
        id: 1,
        author: "Omar",
        body: "This is the first comment",
        replies: [{
            id: 3,
            author: "Riko",
            body: "This is the first reply of the first comment",
            replies: [{
                id: 4,
                author: "Shahd",
                body: "This is the first reply of the first reply",
                replies: [],
            },],
        }],
    },
    {
        id: 2,
        author: "Logy",
        body: "This is the second comment",
        replies: [],
    },
];

export default mockComments;