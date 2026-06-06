export const requestPermissionsAsync = jest.fn(() => Promise.resolve({ status: 'granted' }))
export const addContactAsync = jest.fn(() => Promise.resolve('mock-contact-id'))
export const Fields = { FirstName: 'firstName', PhoneNumbers: 'phoneNumbers', Emails: 'emails' }
