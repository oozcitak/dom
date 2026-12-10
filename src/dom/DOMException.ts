/**
 * Represents the base class of `Error` objects used by this module.
 */
export class DOMException extends Error {
  /**
   * Returns the name of the error message.
   */
  readonly name: string

  /**
   * 
   * @param name - message name
   * @param message - error message
   */
  constructor(name: string, message: string = "") {
    super(message)

    this.name = name
  }

  /**
   * Returns the legacy error code of the error name, or 0 if it has none.
   */
  get code(): number {
    return legacyCodes.indexOf(this.name) + 1
  }
}

/**
 * Error names with a legacy code, in code order (`INDEX_SIZE_ERR` = 1).
 */
const legacyCodes = ["IndexSizeError", "DOMStringSizeError", "HierarchyRequestError",
  "WrongDocumentError", "InvalidCharacterError", "NoDataAllowedError",
  "NoModificationAllowedError", "NotFoundError", "NotSupportedError", "InUseAttributeError",
  "InvalidStateError", "SyntaxError", "InvalidModificationError", "NamespaceError",
  "InvalidAccessError", "ValidationError", "TypeMismatchError", "SecurityError", "NetworkError",
  "AbortError", "URLMismatchError", "QuotaExceededError", "TimeoutError", "InvalidNodeTypeError",
  "DataCloneError"]

// WebIDL constants on the interface and its prototype, in code order
const legacyConstants = ["INDEX_SIZE_ERR", "DOMSTRING_SIZE_ERR", "HIERARCHY_REQUEST_ERR",
  "WRONG_DOCUMENT_ERR", "INVALID_CHARACTER_ERR", "NO_DATA_ALLOWED_ERR",
  "NO_MODIFICATION_ALLOWED_ERR", "NOT_FOUND_ERR", "NOT_SUPPORTED_ERR", "INUSE_ATTRIBUTE_ERR",
  "INVALID_STATE_ERR", "SYNTAX_ERR", "INVALID_MODIFICATION_ERR", "NAMESPACE_ERR",
  "INVALID_ACCESS_ERR", "VALIDATION_ERR", "TYPE_MISMATCH_ERR", "SECURITY_ERR", "NETWORK_ERR",
  "ABORT_ERR", "URL_MISMATCH_ERR", "QUOTA_EXCEEDED_ERR", "TIMEOUT_ERR", "INVALID_NODE_TYPE_ERR",
  "DATA_CLONE_ERR"]
for (let i = 0; i < legacyConstants.length; i++) {
  for (const o of [DOMException, DOMException.prototype]) {
    Object.defineProperty(o, legacyConstants[i], { value: i + 1, enumerable: true })
  }
}

export class DOMStringSizeError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("DOMStringSizeError", message)
  }
}

export class WrongDocumentError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("WrongDocumentError", "The object is in the wrong document. " + message)
  }
}

export class NoDataAllowedError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("NoDataAllowedError", message)
  }
}

export class NoModificationAllowedError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("NoModificationAllowedError", "The object can not be modified. " + message)
  }
}

export class NotSupportedError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("NotSupportedError", "The operation is not supported. " + message)
  }
}

export class InUseAttributeError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("InUseAttributeError", message)
  }
}

export class InvalidStateError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("InvalidStateError", "The object is in an invalid state. " + message)
  }
}

export class InvalidModificationError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("InvalidModificationError", "The object can not be modified in this way. " + message)
  }
}

export class NamespaceError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("NamespaceError", "The operation is not allowed by Namespaces in XML. [XMLNS] " + message)
  }
}

export class InvalidAccessError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("InvalidAccessError", "The object does not support the operation or argument. " + message)
  }
}

export class ValidationError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("ValidationError", message)
  }
}

export class TypeMismatchError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("TypeMismatchError", message)
  }
}

export class SecurityError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("SecurityError", "The operation is insecure. " + message)
  }
}

export class NetworkError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("NetworkError", "A network error occurred. " + message)
  }
}

export class AbortError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("AbortError", "The operation was aborted. " + message)
  }
}

export class URLMismatchError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("URLMismatchError", "The given URL does not match another URL. " + message)
  }
}

export class QuotaExceededError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("QuotaExceededError", "The quota has been exceeded. " + message)
  }
}

export class TimeoutError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("TimeoutError", "The operation timed out. " + message)
  }
}

export class InvalidNodeTypeError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("InvalidNodeTypeError", "The supplied node is incorrect or has an incorrect ancestor for this operation. " + message)
  }
}

export class DataCloneError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("DataCloneError", "The object can not be cloned. " + message)
  }
}

export class NotImplementedError extends DOMException {
  /**
  * @param message - error message
  */
  constructor(message: string = "") {
    super("NotImplementedError", "The DOM method is not implemented by this module. " + message)
  }
}



export class HierarchyRequestError extends DOMException {
  /**
   * @param message - error message
   */
  constructor(message: string = "") {
    super("HierarchyRequestError", "The operation would yield an incorrect node tree. " + message)
  }
}

export class NotFoundError extends DOMException {
  /**
   * @param message - error message
   */
  constructor(message: string = "") {
    super("NotFoundError", "The object can not be found here. " + message)
  }
}

export class IndexSizeError extends DOMException {
  /**
   * @param message - error message
   */
  constructor(message: string = "") {
    super("IndexSizeError", "The index is not in the allowed range. " + message)
  }
}

export class SyntaxError extends DOMException {
  /**
   * @param message - error message
   */
  constructor(message: string = "") {
    super("SyntaxError", "The string did not match the expected pattern. " + message)
  }
}

export class InvalidCharacterError extends DOMException {
  /**
   * @param message - error message
   */
  constructor(message: string = "") {
    super("InvalidCharacterError", "The string contains invalid characters. " + message)
  }
}
