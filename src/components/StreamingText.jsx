import React from "react";

const StreamingText = ({ message }) => {
  const cleanMessage = message.replace(/[\*\#]|\[CORRECT\]/g, "").replace(/sriram/g, "shriram");

  return <span>{cleanMessage}</span>;
};

export default StreamingText;
